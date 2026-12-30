import {
  ABES_CLOUD_RATE_CARD,
  SYSTEM_PARAMETERS,
  type IaaSVmSize,
} from "@/config/cloudwise";
import { formatHour } from "./format";
import { recommendArchitecture } from "./recommender";
import type {
  BreakEvenAnalysis,
  BreakEvenPoint,
  CostOptionBreakdown,
  ElasticitySimulation,
  EstimateResponse,
  HourlyElasticityPoint,
  WorkloadInput,
} from "./types";

const round2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * PDF Page 1 Formula:
 * Instances needed in an hour = ceiling(req/s ÷ (instance capacity × target utilisation)),
 * never below minimum instances.
 */
export function calculateInstancesNeeded(
  rps: number,
  capacityRps: number,
  targetUtilisation: number = SYSTEM_PARAMETERS.targetUtilisation,
  minInstances: number = SYSTEM_PARAMETERS.minInstances
): number {
  if (!Number.isFinite(capacityRps) || capacityRps <= 0) {
    return minInstances;
  }
  const safeRps = Math.max(0, rps);
  const effectivePerInstance = capacityRps * targetUtilisation;
  const raw = Math.ceil(safeRps / effectivePerInstance);
  return Math.max(minInstances, raw);
}

/**
 * Simulates 24-hour elastic scaling with the configured scale-up delay.
 * A new instance requested at hour h begins serving traffic at hour h + scaleUpDelayHours.
 * Scale-down takes effect immediately.
 */
export function simulateElasticity(
  trafficCurve: number[],
  capacityRps: number,
  hourlyRateInr: number,
  basisLabel: string
): ElasticitySimulation {
  const targetUtilisation: number = SYSTEM_PARAMETERS.targetUtilisation;
  const minInstances: number = SYSTEM_PARAMETERS.minInstances;
  const scaleUpDelayHours: number = SYSTEM_PARAMETERS.scaleUpDelayHours;
  const daysPerMonth: number = SYSTEM_PARAMETERS.daysPerMonth;

  const needed = trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, capacityRps, targetUtilisation, minInstances)
  );
  const peakRps = Math.max(...trafficCurve, 0);
  const avgRps =
    trafficCurve.reduce((sum, v) => sum + v, 0) / Math.max(trafficCurve.length, 1);
  const peakInstances = Math.max(...needed, minInstances);

  // Track booting instances arriving at future hours
  const arrivals = new Array<number>(24 + Math.max(scaleUpDelayHours, 1)).fill(0);
  let ready = needed[0] ?? minInstances;

  const hourly: HourlyElasticityPoint[] = [];
  const slaBreachHours: number[] = [];

  for (let hour = 0; hour < 24; hour++) {
    const rps = Math.max(0, trafficCurve[hour] ?? 0);
    const neededInstances = needed[hour];

    // Instances that finished booting arrive now
    ready += arrivals[hour] ?? 0;

    let runningInstances: number;
    if (hour === 0) {
      runningInstances = neededInstances;
      ready = neededInstances;
    } else if (neededInstances > ready) {
      // Need more instances: serve with what is ready now; schedule shortfall after delay
      const shortfall = neededInstances - ready;
      if (scaleUpDelayHours === 0) {
        ready = neededInstances;
        runningInstances = neededInstances;
      } else {
        runningInstances = ready;
        const arrivalHour = hour + scaleUpDelayHours;
        if (arrivalHour < arrivals.length) {
          arrivals[arrivalHour] += shortfall;
        }
      }
    } else {
      // Scale down immediately to save cost
      // Cancel any pending boot if we now have enough (simplified by keeping ready = needed)
      runningInstances = Math.max(minInstances, neededInstances);
      ready = runningInstances;
      // Clear pending future arrivals so we don't over-launch after traffic already dropped
      for (let future = hour + 1; future < arrivals.length; future++) {
        arrivals[future] = 0;
      }
    }

    const effectiveCapacityRps = round2(
      runningInstances * capacityRps * targetUtilisation
    );
    const shortfallInstances = Math.max(0, neededInstances - runningInstances);
    const slaBreach = shortfallInstances > 0;
    if (slaBreach) {
      slaBreachHours.push(hour);
    }

    hourly.push({
      hour,
      hourLabel: formatHour(hour),
      rps: round2(rps),
      neededInstances,
      runningInstances,
      fixedPeakInstances: peakInstances,
      effectiveCapacityRps,
      slaBreach,
      shortfallInstances,
      hourlyCostElasticInr: round2(neededInstances * hourlyRateInr),
      hourlyCostFixedInr: round2(peakInstances * hourlyRateInr),
    });
  }

  const totalDailyNeededHours = needed.reduce((sum, n) => sum + n, 0);
  const totalDailyFixedHours = peakInstances * 24;
  const totalMonthlyNeededHours = totalDailyNeededHours * daysPerMonth;
  const totalMonthlyFixedHours = totalDailyFixedHours * daysPerMonth;

  const overProvisioningWastePct =
    totalMonthlyFixedHours > 0
      ? round2(
          ((totalMonthlyFixedHours - totalMonthlyNeededHours) /
            totalMonthlyFixedHours) *
            100
        )
      : 0;

  const fixedMonthlyComputeInr = round2(totalMonthlyFixedHours * hourlyRateInr);
  const elasticMonthlyComputeInr = round2(totalMonthlyNeededHours * hourlyRateInr);
  const moneySavedMonthlyInr = round2(
    fixedMonthlyComputeInr - elasticMonthlyComputeInr
  );

  return {
    basisLabel,
    instanceCapacityRps: capacityRps,
    hourlyRateInr,
    targetUtilisationPct: Math.round(targetUtilisation * 100),
    scaleUpDelayHours,
    minInstances,
    peakRps: round2(peakRps),
    avgRps: round2(avgRps),
    peakInstances,
    totalDailyNeededHours,
    totalDailyFixedHours,
    totalMonthlyNeededHours,
    totalMonthlyFixedHours,
    overProvisioningWastePct,
    fixedMonthlyComputeInr,
    elasticMonthlyComputeInr,
    moneySavedMonthlyInr,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
    hourly,
  };
}

/**
 * Picks the cheapest IaaS VM size (small, medium, large) for on-demand elastic billing.
 */
function pickBestVmSize(trafficCurve: number[]): IaaSVmSize {
  const sizes: IaaSVmSize[] = ["small", "medium", "large"];
  let bestSize: IaaSVmSize = "small";
  let bestCost = Number.POSITIVE_INFINITY;

  for (const size of sizes) {
    const vm = ABES_CLOUD_RATE_CARD.iaasVms[size];
    const dailyHours = trafficCurve.reduce(
      (sum, rps) => sum + calculateInstancesNeeded(rps, vm.capacityRps),
      0
    );
    const monthlyCost = dailyHours * SYSTEM_PARAMETERS.daysPerMonth * vm.hourlyRateInr;
    if (monthlyCost < bestCost) {
      bestCost = monthlyCost;
      bestSize = size;
    }
  }
  return bestSize;
}

/**
 * Bonus feature: Break-even chart showing the month when On-Premise becomes cheaper than cloud.
 */
function calculateBreakEven(
  costComparison: CostOptionBreakdown[],
  onPremiseServerCount: number,
  storageMonthlyInr: number,
  transferMonthlyInr: number
): BreakEvenAnalysis {
  const horizonMonths = 48;
  const { capexPerServerInr, monthlyPowerAndUpkeepPerServerInr } =
    ABES_CLOUD_RATE_CARD.onPremise;

  const onPremiseUpfrontInr = round2(capexPerServerInr * onPremiseServerCount);
  const onPremiseMonthlyRecurringInr = round2(
    monthlyPowerAndUpkeepPerServerInr * onPremiseServerCount +
      storageMonthlyInr +
      transferMonthlyInr
  );

  const iaasOnDemand = costComparison.find((c) => c.id === "iaas-ondemand")!;
  const iaasReserved = costComparison.find((c) => c.id === "iaas-reserved")!;
  const paas = costComparison.find((c) => c.id === "paas")!;
  const saas = costComparison.find((c) => c.id === "saas")!;

  const cloudOptions = [iaasOnDemand, iaasReserved, paas, saas];
  const cheapestCloud = cloudOptions.reduce((best, cur) =>
    cur.totalMonthlyInr < best.totalMonthlyInr ? cur : best
  );

  const series: BreakEvenPoint[] = [];
  let breakEvenVsCheapest: number | null = null;
  let breakEvenVsIaasOd: number | null = null;
  let breakEvenVsPaas: number | null = null;

  for (let month = 1; month <= horizonMonths; month++) {
    const onPremCum = round2(
      onPremiseUpfrontInr + onPremiseMonthlyRecurringInr * month
    );
    const iaasOdCum = round2(iaasOnDemand.totalMonthlyInr * month);
    const iaasResCum = round2(iaasReserved.totalMonthlyInr * month);
    const paasCum = round2(paas.totalMonthlyInr * month);
    const saasCum = round2(saas.totalMonthlyInr * month);
    const cheapestCum = round2(cheapestCloud.totalMonthlyInr * month);

    if (breakEvenVsCheapest === null && onPremCum <= cheapestCum) {
      breakEvenVsCheapest = month;
    }
    if (breakEvenVsIaasOd === null && onPremCum <= iaasOdCum) {
      breakEvenVsIaasOd = month;
    }
    if (breakEvenVsPaas === null && onPremCum <= paasCum) {
      breakEvenVsPaas = month;
    }

    series.push({
      month,
      onPremiseCumulativeInr: onPremCum,
      iaasOnDemandCumulativeInr: iaasOdCum,
      iaasReservedCumulativeInr: iaasResCum,
      paasCumulativeInr: paasCum,
      saasCumulativeInr: saasCum,
    });
  }

  return {
    horizonMonths,
    cheapestCloudLabel: cheapestCloud.label,
    cheapestCloudMonthlyInr: cheapestCloud.totalMonthlyInr,
    onPremiseUpfrontInr,
    onPremiseMonthlyRecurringInr,
    breakEvenMonthVsCheapestCloud: breakEvenVsCheapest,
    breakEvenMonthVsIaasOnDemand: breakEvenVsIaasOd,
    breakEvenMonthVsPaas: breakEvenVsPaas,
    series,
  };
}

/**
 * Computes full cost comparison, recommendation, elasticity simulation, and break-even analysis.
 */
export function estimateWorkload(workload: WorkloadInput): EstimateResponse {
  const { daysPerMonth, hoursPerMonth, targetUtilisation, minInstances, scaleUpDelayHours } =
    SYSTEM_PARAMETERS;
  const rc = ABES_CLOUD_RATE_CARD;

  const selectedVmSize: IaaSVmSize =
    workload.vmSize ?? pickBestVmSize(workload.trafficCurve);
  const vm = rc.iaasVms[selectedVmSize];

  const storageMonthlyInr = round2(workload.storageGb * rc.storage.pricePerGbMonthInr);
  const transferMonthlyInr = round2(
    workload.dataOutGb * rc.dataTransferOut.pricePerGbInr
  );

  // 1. On-demand IaaS (elastic)
  const iaasSim = simulateElasticity(
    workload.trafficCurve,
    vm.capacityRps,
    vm.hourlyRateInr,
    `${vm.label} (${vm.specs})`
  );
  const iaasOnDemandCompute = iaasSim.elasticMonthlyComputeInr;
  const iaasOnDemandTotal = round2(
    iaasOnDemandCompute + storageMonthlyInr + transferMonthlyInr
  );

  // 2. Reserved IaaS (40% off, billed for all 720 hours of the month, sized for peak)
  const reservedRatePerHour = round2(
    vm.hourlyRateInr * (1 - rc.reservedIaas.discountFraction)
  );
  const reservedInstances = iaasSim.peakInstances;
  const iaasReservedCompute = round2(
    reservedInstances * reservedRatePerHour * rc.reservedIaas.billedHoursPerMonth
  );
  const iaasReservedTotal = round2(
    iaasReservedCompute + storageMonthlyInr + transferMonthlyInr
  );

  // 3. PaaS (elastic, scales one instance at a time)
  const paasSim = simulateElasticity(
    workload.trafficCurve,
    rc.paas.capacityRps,
    rc.paas.hourlyRateInr,
    rc.paas.label
  );
  const paasCompute = paasSim.elasticMonthlyComputeInr;
  const paasTotal = round2(paasCompute + storageMonthlyInr + transferMonthlyInr);

  // 4. SaaS (₹150/user/month, unlimited capacity)
  const saasCompute = round2(workload.users * rc.saas.pricePerUserPerMonthInr);
  const saasTotal = round2(saasCompute + storageMonthlyInr + transferMonthlyInr);

  // 5. On-Premise (= VM Large capacity, ₹2,40,000 over 36 mo + ₹3,000/mo power & upkeep per server)
  const peakRps = Math.max(...workload.trafficCurve, 0);
  const onPremServers = calculateInstancesNeeded(peakRps, rc.onPremise.capacityRps);
  const onPremMonthlyAmortized =
    (rc.onPremise.capexPerServerInr / rc.onPremise.amortizationMonths) *
    onPremServers;
  const onPremMonthlyPower =
    rc.onPremise.monthlyPowerAndUpkeepPerServerInr * onPremServers;
  const onPremCompute = round2(onPremMonthlyAmortized + onPremMonthlyPower);
  const onPremTotal = round2(
    onPremCompute + storageMonthlyInr + transferMonthlyInr
  );

  const safeUsers = Math.max(1, workload.users);

  const rawComparison: CostOptionBreakdown[] = [
    {
      id: "iaas-ondemand",
      label: "On-Demand IaaS",
      sublabel: `${vm.label} · ${vm.specs} · ₹${vm.hourlyRateInr}/hr`,
      serviceModel: "IaaS",
      computeMonthlyInr: iaasOnDemandCompute,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr: iaasOnDemandTotal,
      upfrontCapexInr: 0,
      costPerUserInr: round2(iaasOnDemandTotal / safeUsers),
      instancesPeak: iaasSim.peakInstances,
      instancesSummary: `${iaasSim.totalDailyNeededHours} inst-hrs/day (peak ${iaasSim.peakInstances})`,
      isCheapest: false,
    },
    {
      id: "iaas-reserved",
      label: "Reserved IaaS",
      sublabel: `${vm.label} · 40% off · 720 hrs/mo`,
      serviceModel: "IaaS",
      computeMonthlyInr: iaasReservedCompute,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr: iaasReservedTotal,
      upfrontCapexInr: 0,
      costPerUserInr: round2(iaasReservedTotal / safeUsers),
      instancesPeak: reservedInstances,
      instancesSummary: `${reservedInstances} reserved × 720 hrs/mo`,
      isCheapest: false,
    },
    {
      id: "paas",
      label: "PaaS App Instances",
      sublabel: `150 req/s each · ₹${rc.paas.hourlyRateInr}/hr`,
      serviceModel: "PaaS",
      computeMonthlyInr: paasCompute,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr: paasTotal,
      upfrontCapexInr: 0,
      costPerUserInr: round2(paasTotal / safeUsers),
      instancesPeak: paasSim.peakInstances,
      instancesSummary: `${paasSim.totalDailyNeededHours} inst-hrs/day (peak ${paasSim.peakInstances})`,
      isCheapest: false,
    },
    {
      id: "saas",
      label: "SaaS Subscription",
      sublabel: `₹${rc.saas.pricePerUserPerMonthInr}/user/mo · Unlimited`,
      serviceModel: "SaaS",
      computeMonthlyInr: saasCompute,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr: saasTotal,
      upfrontCapexInr: 0,
      costPerUserInr: round2(saasTotal / safeUsers),
      instancesPeak: 0,
      instancesSummary: `${workload.users} licensed users`,
      isCheapest: false,
    },
    {
      id: "on-premise",
      label: "On-Premise Server",
      sublabel: `${onPremServers} × VM Large equiv. (36 mo amort.)`,
      serviceModel: "On-Premise",
      computeMonthlyInr: onPremCompute,
      storageMonthlyInr,
      transferMonthlyInr,
      totalMonthlyInr: onPremTotal,
      upfrontCapexInr: round2(rc.onPremise.capexPerServerInr * onPremServers),
      costPerUserInr: round2(onPremTotal / safeUsers),
      instancesPeak: onPremServers,
      instancesSummary: `${onPremServers} physical server${onPremServers === 1 ? "" : "s"}`,
      isCheapest: false,
    },
  ];

  const minTotal = Math.min(...rawComparison.map((c) => c.totalMonthlyInr));
  let cheapestMarked = false;
  const costComparison = rawComparison.map((item) => {
    if (!cheapestMarked && item.totalMonthlyInr === minTotal) {
      cheapestMarked = true;
      return { ...item, isCheapest: true };
    }
    return item;
  });

  const cheapestOption =
    costComparison.find((c) => c.isCheapest) ?? costComparison[0];

  const recommendation = recommendArchitecture(workload);

  // Use PaaS simulation if PaaS is recommended, otherwise IaaS simulation
  const elasticity =
    recommendation.serviceModel === "PaaS" ? paasSim : iaasSim;

  const breakEven = calculateBreakEven(
    costComparison,
    onPremServers,
    storageMonthlyInr,
    transferMonthlyInr
  );

  return {
    workload: {
      ...workload,
      vmSize: selectedVmSize,
    },
    selectedVmSize,
    systemParameters: {
      targetUtilisation,
      minInstances,
      scaleUpDelayHours,
      daysPerMonth,
      hoursPerMonth,
    },
    costComparison,
    cheapestOption,
    recommendation,
    elasticity,
    breakEven,
  };
}
