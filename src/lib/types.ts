import type { IaaSVmSize } from "@/config/cloudwise";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  name: string;
  users: number;
  trafficCurve: number[]; // length 24, req/s
  storageGb: number;
  dataOutGb: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  /** Optional explicit VM size for IaaS comparison; defaults to auto-pick cheapest */
  vmSize?: IaaSVmSize;
}

export type CostOptionId =
  | "iaas-ondemand"
  | "iaas-reserved"
  | "paas"
  | "saas"
  | "on-premise";

export interface CostOptionBreakdown {
  id: CostOptionId;
  label: string;
  sublabel: string;
  serviceModel: ServiceModel | "On-Premise";
  computeMonthlyInr: number;
  storageMonthlyInr: number;
  transferMonthlyInr: number;
  totalMonthlyInr: number;
  upfrontCapexInr: number;
  costPerUserInr: number;
  instancesPeak: number;
  instancesSummary: string;
  isCheapest: boolean;
}

export interface HourlyElasticityPoint {
  hour: number;
  hourLabel: string;
  rps: number;
  neededInstances: number;
  runningInstances: number;
  fixedPeakInstances: number;
  effectiveCapacityRps: number;
  slaBreach: boolean;
  shortfallInstances: number;
  hourlyCostElasticInr: number;
  hourlyCostFixedInr: number;
}

export interface ElasticitySimulation {
  basisLabel: string;
  instanceCapacityRps: number;
  hourlyRateInr: number;
  targetUtilisationPct: number;
  scaleUpDelayHours: number;
  minInstances: number;
  peakRps: number;
  avgRps: number;
  peakInstances: number;
  totalDailyNeededHours: number;
  totalDailyFixedHours: number;
  totalMonthlyNeededHours: number;
  totalMonthlyFixedHours: number;
  overProvisioningWastePct: number;
  fixedMonthlyComputeInr: number;
  elasticMonthlyComputeInr: number;
  moneySavedMonthlyInr: number;
  slaBreachHours: number[];
  slaBreachCount: number;
  hourly: HourlyElasticityPoint[];
}

export interface RecommendationRule {
  id: string;
  category: "Service Model" | "Deployment Model";
  priority: number;
  condition: string;
  outcome: ServiceModel | DeploymentModel;
  rationale: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceReason: string;
  deploymentReason: string;
  matchedServiceRuleId: string;
  matchedDeploymentRuleId: string;
  summary: string;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeInr: number;
  iaasOnDemandCumulativeInr: number;
  iaasReservedCumulativeInr: number;
  paasCumulativeInr: number;
  saasCumulativeInr: number;
}

export interface BreakEvenAnalysis {
  horizonMonths: number;
  cheapestCloudLabel: string;
  cheapestCloudMonthlyInr: number;
  onPremiseUpfrontInr: number;
  onPremiseMonthlyRecurringInr: number;
  breakEvenMonthVsCheapestCloud: number | null;
  breakEvenMonthVsIaasOnDemand: number | null;
  breakEvenMonthVsPaas: number | null;
  series: BreakEvenPoint[];
}

export interface EstimateResponse {
  workload: WorkloadInput;
  selectedVmSize: IaaSVmSize;
  systemParameters: {
    targetUtilisation: number;
    minInstances: number;
    scaleUpDelayHours: number;
    daysPerMonth: number;
    hoursPerMonth: number;
  };
  costComparison: CostOptionBreakdown[];
  cheapestOption: CostOptionBreakdown;
  recommendation: RecommendationResult;
  elasticity: ElasticitySimulation;
  breakEven: BreakEvenAnalysis;
}

export interface SavedScenario {
  id: string;
  name: string;
  workload: WorkloadInput;
  estimate: EstimateResponse;
  createdAt: string;
}
