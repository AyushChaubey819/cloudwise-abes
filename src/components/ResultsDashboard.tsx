"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  ComposedChart,
  Area,
  ReferenceLine,
} from "recharts";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Cpu,
  HardDrive,
  Network,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { formatHour, formatInr, formatPct } from "@/lib/format";
import type { EstimateResponse } from "@/lib/types";
import Link from "next/link";

interface ResultsDashboardProps {
  estimate: EstimateResponse;
}

const SERVICE_BADGE: Record<string, string> = {
  IaaS: "bg-sky-50 text-sky-700 border-sky-200",
  PaaS: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SaaS: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const DEPLOYMENT_BADGE: Record<string, string> = {
  Public: "bg-violet-50 text-violet-700 border-violet-200",
  Private: "bg-amber-50 text-amber-700 border-amber-200",
  Hybrid: "bg-teal-50 text-teal-700 border-teal-200",
  Community: "bg-rose-50 text-rose-700 border-rose-200",
};

export function ResultsDashboard({ estimate }: ResultsDashboardProps) {
  const {
    costComparison,
    cheapestOption,
    recommendation,
    elasticity,
    breakEven,
    workload,
  } = estimate;

  const stackedCostData = costComparison.map((c) => ({
    name: c.label.replace(" App Instances", "").replace(" Subscription", ""),
    Compute: Math.round(c.computeMonthlyInr),
    Storage: Math.round(c.storageMonthlyInr),
    "Data Transfer": Math.round(c.transferMonthlyInr),
  }));

  const elasticityChartData = elasticity.hourly.map((pt) => ({
    hour: pt.hourLabel,
    "Needed instances": pt.neededInstances,
    "Running (with 1h delay)": pt.runningInstances,
    "Fixed peak": pt.fixedPeakInstances,
    rps: pt.rps,
    slaBreach: pt.slaBreach,
  }));

  const breakEvenChartData = breakEven.series.map((p) => ({
    month: `M${p.month}`,
    monthNum: p.month,
    "On-Premise": Math.round(p.onPremiseCumulativeInr),
    "On-Demand IaaS": Math.round(p.iaasOnDemandCumulativeInr),
    "Reserved IaaS": Math.round(p.iaasReservedCumulativeInr),
    PaaS: Math.round(p.paasCumulativeInr),
  }));

  return (
    <div className="space-y-6">
      {/* 1. Recommendation Summary Card */}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-5 text-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                Recommended Architecture
              </p>
              <h2 className="mt-1 text-2xl font-bold">
                {recommendation.summary}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                Rule {recommendation.matchedServiceRuleId} · {recommendation.serviceModel}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                Rule {recommendation.matchedDeploymentRuleId} · {recommendation.deploymentModel}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Service Model
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  SERVICE_BADGE[recommendation.serviceModel] ?? ""
                }`}
              >
                {recommendation.serviceModel}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {recommendation.serviceReason}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Deployment Model
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  DEPLOYMENT_BADGE[recommendation.deploymentModel] ?? ""
                }`}
              >
                {recommendation.deploymentModel}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {recommendation.deploymentReason}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-3 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Lowest monthly cost option:{" "}
            <strong className="text-slate-900">{cheapestOption.label}</strong> at{" "}
            <strong className="text-emerald-700">
              {formatInr(cheapestOption.totalMonthlyInr)}/mo
            </strong>
          </span>
          <Link
            href="/how-we-decide"
            className="font-semibold text-indigo-600 hover:underline"
          >
            View all decision rules →
          </Link>
        </div>
      </section>

      {/* 2. Quick KPI Row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Award className="h-4 w-4 text-emerald-600" />
            Cheapest Monthly Total
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900">
            {formatInr(cheapestOption.totalMonthlyInr)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {cheapestOption.label} ({formatInr(cheapestOption.costPerUserInr, 2)}/user)
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <TrendingDown className="h-4 w-4 text-indigo-600" />
            Money Saved by Scaling
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900">
            {formatInr(elasticity.moneySavedMonthlyInr)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            vs fixed peak ({elasticity.peakInstances} instances × 720h)
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Cpu className="h-4 w-4 text-violet-600" />
            Over-Provisioning Waste
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900">
            {formatPct(elasticity.overProvisioningWastePct)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {elasticity.totalMonthlyFixedHours - elasticity.totalMonthlyNeededHours} idle inst-hrs/mo
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <AlertTriangle
              className={`h-4 w-4 ${
                elasticity.slaBreachCount > 0 ? "text-amber-600" : "text-emerald-600"
              }`}
            />
            SLA Breach Hours
          </div>
          <p className="mt-2 text-xl font-bold text-slate-900">
            {elasticity.slaBreachCount} / 24 hrs
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Due to {elasticity.scaleUpDelayHours}h scale-up delay
          </p>
        </div>
      </section>

      {/* 3. Monthly Cost Comparison (30 days) */}
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Monthly Cost Comparison (30-day month · 720 hrs)
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">
              Compute, storage ({workload.storageGb} GB × ₹2), and data transfer out ({workload.dataOutGb} GB × ₹5) shown separately.
            </p>
          </div>
        </div>

        <div className="mt-5 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stackedCostData} margin={{ top: 10, right: 16, left: 8, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
              <YAxis
                tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                tick={{ fontSize: 12, fill: "#475569" }}
              />
              <Tooltip
                formatter={(value: number) => formatInr(value)}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Compute" stackId="a" fill="#4f46e5" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Storage" stackId="a" fill="#0ea5e9" />
              <Bar dataKey="Data Transfer" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 pr-4">Option</th>
                <th className="py-3 px-3 text-right">
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="h-3.5 w-3.5" /> Compute
                  </span>
                </th>
                <th className="py-3 px-3 text-right">
                  <span className="inline-flex items-center gap-1">
                    <HardDrive className="h-3.5 w-3.5" /> Storage
                  </span>
                </th>
                <th className="py-3 px-3 text-right">
                  <span className="inline-flex items-center gap-1">
                    <Network className="h-3.5 w-3.5" /> Transfer
                  </span>
                </th>
                <th className="py-3 px-3 text-right">Total / mo</th>
                <th className="py-3 pl-3 text-right">Per User</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costComparison.map((row) => (
                <tr
                  key={row.id}
                  className={row.isCheapest ? "bg-emerald-50/50" : "hover:bg-slate-50/70"}
                >
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{row.label}</span>
                      {row.isCheapest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> Cheapest
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {row.sublabel} · {row.instancesSummary}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-right font-medium text-slate-700">
                    {formatInr(row.computeMonthlyInr)}
                  </td>
                  <td className="py-3.5 px-3 text-right text-slate-600">
                    {formatInr(row.storageMonthlyInr)}
                  </td>
                  <td className="py-3.5 px-3 text-right text-slate-600">
                    {formatInr(row.transferMonthlyInr)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-slate-900">
                    {formatInr(row.totalMonthlyInr)}
                  </td>
                  <td className="py-3.5 pl-3 text-right text-slate-600">
                    {formatInr(row.costPerUserInr, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. Elasticity Simulator */}
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              24-Hour Elasticity Simulator
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">
              Simulated on <strong>{elasticity.basisLabel}</strong> ({elasticity.instanceCapacityRps} req/s capacity,{" "}
              {elasticity.targetUtilisationPct}% target utilisation, min {elasticity.minInstances} instance,{" "}
              {elasticity.scaleUpDelayHours}h scale-up delay).
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
              Peak: {elasticity.peakRps} req/s
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
              Avg: {elasticity.avgRps.toFixed(1)} req/s
            </span>
          </div>
        </div>

        <div className="mt-5 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={elasticityChartData}
              margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="hour" tick={{ fontSize: 11, fill: "#475569" }} />
              <YAxis
                allowDecimals={false}
                label={{
                  value: "Instances",
                  angle: -90,
                  position: "insideLeft",
                  style: { fontSize: 12, fill: "#64748b" },
                }}
                tick={{ fontSize: 12, fill: "#475569" }}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area
                type="stepAfter"
                dataKey="Fixed peak"
                fill="#fee2e2"
                stroke="#ef4444"
                strokeDasharray="5 4"
                strokeWidth={2}
                fillOpacity={0.35}
              />
              <Line
                type="stepAfter"
                dataKey="Needed instances"
                stroke="#4f46e5"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="stepAfter"
                dataKey="Running (with 1h delay)"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={(props) => {
                  const { cx, cy, payload } = props;
                  if (!payload?.slaBreach) {
                    return <circle key={payload?.hour} cx={cx} cy={cy} r={2.5} fill="#f59e0b" />;
                  }
                  return (
                    <circle
                      key={`breach-${payload.hour}`}
                      cx={cx}
                      cy={cy}
                      r={5.5}
                      fill="#dc2626"
                      stroke="#fff"
                      strokeWidth={1.5}
                    />
                  );
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* SLA Breach Alert Banner */}
        <div
          className={`mt-5 rounded-xl border p-4 ${
            elasticity.slaBreachCount > 0
              ? "border-amber-200 bg-amber-50/70"
              : "border-emerald-200 bg-emerald-50/70"
          }`}
        >
          {elasticity.slaBreachCount > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                {elasticity.slaBreachCount} SLA Breach Hour
                {elasticity.slaBreachCount === 1 ? "" : "s"} Detected (1-hour scale-up delay)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {elasticity.slaBreachHours.map((h) => {
                  const pt = elasticity.hourly[h];
                  return (
                    <span
                      key={h}
                      className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900"
                    >
                      {formatHour(h)} · need {pt.neededInstances}, serving {pt.runningInstances} ({pt.rps} req/s)
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Zero SLA breaches across all 24 hours — traffic never jumped above running capacity.
            </div>
          )}
        </div>

        {/* Collapsible hourly table */}
        <details className="mt-4 group">
          <summary className="cursor-pointer text-xs font-semibold text-indigo-600 hover:underline">
            Show full 24-hour simulation table
          </summary>
          <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Hour</th>
                  <th className="px-3 py-2 text-right">Traffic (req/s)</th>
                  <th className="px-3 py-2 text-right">Needed</th>
                  <th className="px-3 py-2 text-right">Running</th>
                  <th className="px-3 py-2 text-right">Fixed Peak</th>
                  <th className="px-3 py-2 text-right">Eff. Cap (req/s)</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {elasticity.hourly.map((pt) => (
                  <tr
                    key={pt.hour}
                    className={pt.slaBreach ? "bg-amber-50/70" : "hover:bg-slate-50"}
                  >
                    <td className="px-3 py-1.5 font-medium text-slate-800">{pt.hourLabel}</td>
                    <td className="px-3 py-1.5 text-right">{pt.rps}</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-indigo-700">
                      {pt.neededInstances}
                    </td>
                    <td className="px-3 py-1.5 text-right">{pt.runningInstances}</td>
                    <td className="px-3 py-1.5 text-right text-slate-500">
                      {pt.fixedPeakInstances}
                    </td>
                    <td className="px-3 py-1.5 text-right">{pt.effectiveCapacityRps}</td>
                    <td className="px-3 py-1.5">
                      {pt.slaBreach ? (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                          SLA Breach (−{pt.shortfallInstances})
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          OK
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      {/* 5. Bonus Feature: Break-Even Chart */}
      <section className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-indigo-700">
                Bonus
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                On-Premise vs Cloud Break-Even Analysis (48 Months)
              </h3>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Includes {formatInr(breakEven.onPremiseUpfrontInr)} upfront server capex plus{" "}
              {formatInr(breakEven.onPremiseMonthlyRecurringInr)}/mo power, upkeep, storage & transfer.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
            <TrendingUp className="h-4 w-4 text-indigo-600" />
            {breakEven.breakEvenMonthVsCheapestCloud ? (
              <span>
                Breaks even vs <strong>{breakEven.cheapestCloudLabel}</strong> at{" "}
                <strong className="text-indigo-700">
                  Month {breakEven.breakEvenMonthVsCheapestCloud}
                </strong>
              </span>
            ) : (
              <span>
                Cloud stays cheaper than On-Premise for all{" "}
                <strong>{breakEven.horizonMonths} months</strong>
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={breakEvenChartData}
              margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="month"
                interval={5}
                tick={{ fontSize: 11, fill: "#475569" }}
              />
              <YAxis
                tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
                tick={{ fontSize: 12, fill: "#475569" }}
              />
              <Tooltip
                formatter={(value: number) => formatInr(value)}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {breakEven.breakEvenMonthVsCheapestCloud && (
                <ReferenceLine
                  x={`M${breakEven.breakEvenMonthVsCheapestCloud}`}
                  stroke="#6366f1"
                  strokeDasharray="4 4"
                  label={{
                    value: `Break-even M${breakEven.breakEvenMonthVsCheapestCloud}`,
                    position: "top",
                    fill: "#4f46e5",
                    fontSize: 11,
                  }}
                />
              )}
              <Line
                type="monotone"
                dataKey="On-Premise"
                stroke="#dc2626"
                strokeWidth={2.5}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="On-Demand IaaS"
                stroke="#4f46e5"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="Reserved IaaS"
                stroke="#0ea5e9"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="PaaS"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <p className="text-slate-500">vs Cheapest Cloud ({breakEven.cheapestCloudLabel})</p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {breakEven.breakEvenMonthVsCheapestCloud
                ? `Month ${breakEven.breakEvenMonthVsCheapestCloud}`
                : `> ${breakEven.horizonMonths} months`}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <p className="text-slate-500">vs On-Demand IaaS</p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {breakEven.breakEvenMonthVsIaasOnDemand
                ? `Month ${breakEven.breakEvenMonthVsIaasOnDemand}`
                : `> ${breakEven.horizonMonths} months`}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <p className="text-slate-500">vs PaaS App Instances</p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {breakEven.breakEvenMonthVsPaas
                ? `Month ${breakEven.breakEvenMonthVsPaas}`
                : `> ${breakEven.horizonMonths} months`}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
