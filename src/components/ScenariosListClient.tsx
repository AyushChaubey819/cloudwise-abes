"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, GitCompareArrows, Trash2, Calendar } from "lucide-react";
import { formatInr } from "@/lib/format";
import type { SavedScenario } from "@/lib/types";

interface ScenariosListClientProps {
  initialScenarios: SavedScenario[];
}

export function ScenariosListClient({
  initialScenarios,
}: ScenariosListClientProps) {
  const [scenarios, setScenarios] = useState(initialScenarios);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete saved scenario "${name}"?`)) return;
    setDeletingId(id);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || "Failed to delete scenario.");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setErrorMsg("Network error while deleting scenario.");
    } finally {
      setDeletingId(null);
    }
  };

  if (scenarios.length === 0) {
    return (
      <div className="card p-10 text-center">
        <h2 className="text-lg font-bold text-slate-900">No saved scenarios yet</h2>
        <p className="mt-1 text-sm text-slate-500">
          Create a workload on the Advisor page and save it to get a shareable URL.
        </p>
        <Link href="/" className="btn-primary mt-5">
          Go to Advisor
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {scenarios.map((s) => {
          const rec = s.estimate.recommendation;
          const cheapest = s.estimate.cheapestOption;
          return (
            <div key={s.id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/scenario/${s.id}`}
                    className="text-base font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {s.name}
                  </Link>
                  <button
                    type="button"
                    disabled={deletingId === s.id}
                    onClick={() => handleDelete(s.id, s.name)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    title="Delete scenario"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(s.createdAt).toLocaleDateString("en-IN", {
                    dateStyle: "medium",
                  })}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-indigo-700">
                    {rec.serviceModel}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                    {rec.deploymentModel}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                    {s.workload.users} users
                  </span>
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs">
                  <p className="text-slate-500">Cheapest option: {cheapest.label}</p>
                  <p className="mt-0.5 text-lg font-bold text-slate-900">
                    {formatInr(cheapest.totalMonthlyInr)}
                    <span className="text-xs font-normal text-slate-500"> / mo</span>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                <Link
                  href={`/scenario/${s.id}`}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open URL
                </Link>
                <Link
                  href={`/compare?a=${s.id}`}
                  className="btn-primary flex-1 py-2 text-xs"
                >
                  <GitCompareArrows className="h-3.5 w-3.5" />
                  Compare
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
