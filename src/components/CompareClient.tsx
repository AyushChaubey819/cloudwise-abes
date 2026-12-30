"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { formatInr, formatPct } from "@/lib/format";
import type { SavedScenario } from "@/lib/types";

interface CompareClientProps {
  scenarios: SavedScenario[];
  initialA?: string;
  initialB?: string;
}

export function CompareClient({
  scenarios,
  initialA,
  initialB,
}: CompareClientProps) {
  const [idA, setIdA] = useState(initialA && scenarios.some((s) => s.id === initialA) ? initialA : scenarios[0]?.id ?? "");
  const [idB, setIdB] = useState(
    initialB && scenarios.some((s) => s.id === initialB)
      ? initialB
      : scenarios[1]?.id ?? scenarios[0]?.id ?? ""
  );

  const scenarioA = useMemo(
    () => scenarios.find((s) => s.id === idA) ?? null,
    [scenarios, idA]
  );
  const scenarioB = useMemo(
    () => scenarios.find((s) => s.id === idB) ?? null,
    [scenarios, idB]
  );

  if (scenarios.length < 2) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-lg font-bold text-slate-900">
          Save at least 2 scenarios to compare
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          You currently have {scenarios.length} saved scenario
          {scenarios.length === 1 ? "" : "s"}.
        </p>
        <Link href="/" className="btn-primary mt-5">
          Create Scenario on Advisor
        </Link>
      </div>
    );
  }

  const chartData =
    scenarioA && scenarioB
      ? scenarioA.estimate.costComparison.map((optA, idx) => {
          const optB = scenarioB.estimate.costComparison[idx];
          return {
            name: optA.label.replace(" App Instances", "").replace(" Subscription", ""),
            [scenarioA.name]: Math.round(optA.totalMonthlyInr),
            [scenarioB.name]: Math.round(optB?.totalMonthlyInr ?? 0),
          };
        })
      : [];

  const rows =
    scenarioA && scenarioB
      ? [
          {
            metric: "Recommended Architecture",
            a: scenarioA.estimate.recommendation.summary,
            b: scenarioB.estimate.recommendation.summary,
          },
          {
            metric: "Users",
            a: String(scenarioA.workload.users),
            b: String(scenarioB.workload.users),
          },
          {
            metric: "Peak Traffic (req/s)",
            a: `${scenarioA.estimate.elasticity.peakRps} req/s`,
            b: `${scenarioB.estimate.elasticity.peakRps} req/s`,
          },
          {
            metric: "Storage / Data-out",
            a: `${scenarioA.workload.storageGb} GB / ${scenarioA.workload.dataOutGb} GB`,
            b: `${scenarioB.workload.storageGb} GB / ${scenarioB.workload.dataOutGb} GB`,
          },
          {
            metric: "OS Control / On Campus",
            a: `${scenarioA.workload.osControlNeeded ? "Yes" : "No"} / ${scenarioA.workload.dataOnCampus ? "Yes" : "No"}`,
            b: `${scenarioB.workload.osControlNeeded ? "Yes" : "No"} / ${scenarioB.workload.dataOnCampus ? "Yes" : "No"}`,
          },
          {
            metric: "Cheapest Monthly Option",
            a: `${scenarioA.estimate.cheapestOption.label} (${formatInr(
              scenarioA.estimate.cheapestOption.totalMonthlyInr
            )})`,
            b: `${scenarioB.estimate.cheapestOption.label} (${formatInr(
              scenarioB.estimate.cheapestOption.totalMonthlyInr
            )})`,
          },
          {
            metric: "Over-Provisioning Waste",
            a: formatPct(scenarioA.estimate.elasticity.overProvisioningWastePct),
            b: formatPct(scenarioB.estimate.elasticity.overProvisioningWastePct),
          },
          {
            metric: "Money Saved by Scaling",
            a: `${formatInr(scenarioA.estimate.elasticity.moneySavedMonthlyInr)}/mo`,
            b: `${formatInr(scenarioB.estimate.elasticity.moneySavedMonthlyInr)}/mo`,
          },
          {
            metric: "SLA Breach Hours (1h delay)",
            a: `${scenarioA.estimate.elasticity.slaBreachCount} hrs`,
            b: `${scenarioB.estimate.elasticity.slaBreachCount} hrs`,
          },
          {
            metric: "On-Premise Break-Even Month",
            a: scenarioA.estimate.breakEven.breakEvenMonthVsCheapestCloud
              ? `Month ${scenarioA.estimate.breakEven.breakEvenMonthVsCheapestCloud}`
              : "> 48 months",
            b: scenarioB.estimate.breakEven.breakEvenMonthVsCheapestCloud
              ? `Month ${scenarioB.estimate.breakEven.breakEvenMonthVsCheapestCloud}`
              : "> 48 months",
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div className="card grid gap-4 p-5 md:grid-cols-2">
        <label>
          <span className="label text-indigo-700">Scenario A</span>
          <select
            className="input"
            value={idA}
            onChange={(e) => setIdA(e.target.value)}
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatInr(s.estimate.cheapestOption.totalMonthlyInr)}/mo)
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="label text-emerald-700">Scenario B</span>
          <select
            className="input"
            value={idB}
            onChange={(e) => setIdB(e.target.value)}
          >
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatInr(s.estimate.cheapestOption.totalMonthlyInr)}/mo)
              </option>
            ))}
          </select>
        </label>
      </div>

      {scenarioA && scenarioB && (
        <>
          <div className="card p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Monthly Total Cost Comparison (₹ / month)
            </h2>
            <div className="mt-4 h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: 8, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                  <YAxis
                    tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                    tick={{ fontSize: 12, fill: "#475569" }}
                  />
                  <Tooltip
                    formatter={(value: number) => formatInr(value)}
                    contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey={scenarioA.name} fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey={scenarioB.name} fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card overflow-x-auto p-6">
            <h2 className="mb-4 text-lg font-bold text-slate-900">
              Side-by-Side Breakdown
            </h2>
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Metric</th>
                  <th className="py-3 px-4 text-indigo-700">{scenarioA.name}</th>
                  <th className="py-3 pl-4 text-emerald-700">{scenarioB.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.metric} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4 font-medium text-slate-700">{r.metric}</td>
                    <td className="py-3 px-4 text-slate-900">{r.a}</td>
                    <td className="py-3 pl-4 text-slate-900">{r.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
