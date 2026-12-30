"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookmarkPlus, Calculator, Sparkles, AlertCircle } from "lucide-react";
import {
  DEFAULT_WORKLOAD,
  WORKLOAD_TEMPLATES,
  type IaaSVmSize,
} from "@/config/cloudwise";
import { estimateWorkload } from "@/lib/calculator";
import type { WorkloadInput } from "@/lib/types";
import { TrafficCurveEditor } from "./TrafficCurveEditor";
import { ResultsDashboard } from "./ResultsDashboard";

export function AdvisorClient() {
  const router = useRouter();
  const [name, setName] = useState(DEFAULT_WORKLOAD.name);
  const [users, setUsers] = useState(DEFAULT_WORKLOAD.users);
  const [storageGb, setStorageGb] = useState(DEFAULT_WORKLOAD.storageGb);
  const [dataOutGb, setDataOutGb] = useState(DEFAULT_WORKLOAD.dataOutGb);
  const [osControlNeeded, setOsControlNeeded] = useState(
    DEFAULT_WORKLOAD.osControlNeeded
  );
  const [dataOnCampus, setDataOnCampus] = useState(
    DEFAULT_WORKLOAD.dataOnCampus
  );
  const [vmSizeMode, setVmSizeMode] = useState<"auto" | IaaSVmSize>("auto");
  const [trafficCurve, setTrafficCurve] = useState<number[]>([
    ...DEFAULT_WORKLOAD.trafficCurve,
  ]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const workload: WorkloadInput = useMemo(
    () => ({
      name: name.trim() || "Untitled Workload",
      users: Math.max(1, Math.round(Number(users) || 1)),
      storageGb: Math.max(0, Number(storageGb) || 0),
      dataOutGb: Math.max(0, Number(dataOutGb) || 0),
      osControlNeeded,
      dataOnCampus,
      trafficCurve: trafficCurve.map((v) => Math.max(0, Number(v) || 0)),
      vmSize: vmSizeMode === "auto" ? undefined : vmSizeMode,
    }),
    [
      name,
      users,
      storageGb,
      dataOutGb,
      osControlNeeded,
      dataOnCampus,
      trafficCurve,
      vmSizeMode,
    ]
  );

  // Instant client-side estimate using the exact same shared engine as POST /api/estimate
  const estimate = useMemo(() => estimateWorkload(workload), [workload]);

  const applyTemplate = (templateId: string) => {
    const tpl = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setName(tpl.name);
    setUsers(tpl.users);
    setStorageGb(tpl.storageGb);
    setDataOutGb(tpl.dataOutGb);
    setOsControlNeeded(tpl.osControlNeeded);
    setDataOnCampus(tpl.dataOnCampus);
    setTrafficCurve([...tpl.trafficCurve]);
    setErrorMsg(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.error || "Could not save scenario. Make sure DATABASE_URL is configured."
        );
        return;
      }
      router.push(`/scenario/${data.id}`);
    } catch {
      setErrorMsg("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            ABES Cloud Rate Card · Simulated Economics
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Cloud Service-Model &amp; Cost Advisor
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">
            Enter your startup or campus workload to get an instant IaaS/PaaS/SaaS recommendation, 30-day cost breakdown, 24-hour elasticity simulation, and on-premise break-even chart.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-primary shrink-0"
        >
          <BookmarkPlus className="h-4 w-4" />
          {saving ? "Saving..." : "Save & Get Shareable URL"}
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">Unable to save scenario</p>
            <p className="text-xs text-red-700">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Workload Form */}
      <section className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">1. Describe Your Workload</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-slate-500">Templates:</span>
            {WORKLOAD_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  name === tpl.name
                    ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
                title={tpl.description}
              >
                {tpl.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-5">
          <label className="lg:col-span-2">
            <span className="label">Scenario Name</span>
            <input
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. College ERP Portal"
              maxLength={100}
            />
          </label>

          <label>
            <span className="label">Active Users</span>
            <input
              type="number"
              className="input"
              min={1}
              max={10000000}
              value={users}
              onChange={(e) => setUsers(Number(e.target.value))}
            />
          </label>

          <label>
            <span className="label">Storage (GB / month)</span>
            <input
              type="number"
              className="input"
              min={0}
              max={1000000}
              value={storageGb}
              onChange={(e) => setStorageGb(Number(e.target.value))}
            />
          </label>

          <label>
            <span className="label">Data Out (GB / month)</span>
            <input
              type="number"
              className="input"
              min={0}
              max={1000000}
              value={dataOutGb}
              onChange={(e) => setDataOutGb(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-indigo-200">
            <input
              type="checkbox"
              checked={osControlNeeded}
              onChange={(e) => setOsControlNeeded(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-sm font-semibold text-slate-900">OS-level control needed</p>
              <p className="text-xs text-slate-500">Custom kernel, drivers, or legacy binaries</p>
            </div>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-indigo-200">
            <input
              type="checkbox"
              checked={dataOnCampus}
              onChange={(e) => setDataOnCampus(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <p className="text-sm font-semibold text-slate-900">Data must stay on campus</p>
              <p className="text-xs text-slate-500">Strict local residency / compliance policy</p>
            </div>
          </label>

          <label className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs font-semibold text-slate-700">IaaS VM Size Comparison</span>
            <select
              value={vmSizeMode}
              onChange={(e) => setVmSizeMode(e.target.value as "auto" | IaaSVmSize)}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
            >
              <option value="auto">Auto-pick cheapest (currently: {estimate.selectedVmSize})</option>
              <option value="small">VM Small (2 vCPU, 4 GB · 100 req/s · ₹4/hr)</option>
              <option value="medium">VM Medium (4 vCPU, 8 GB · 200 req/s · ₹8/hr)</option>
              <option value="large">VM Large (8 vCPU, 16 GB · 400 req/s · ₹16/hr)</option>
            </select>
          </label>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <TrafficCurveEditor values={trafficCurve} onChange={setTrafficCurve} />
        </div>
      </section>

      {/* Live Analysis Dashboard */}
      <ResultsDashboard estimate={estimate} />
    </div>
  );
}
