import type { SavedScenario } from "@/lib/types";
import { Database } from "lucide-react";
import { DatabaseConfigError, listScenarios } from "@/lib/db";
import { CompareClient } from "@/components/CompareClient";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  let scenarios: SavedScenario[] = [];
  let dbError: string | null = null;

  try {
    scenarios = await listScenarios();
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      dbError = err.message;
    } else {
      throw err;
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Compare Two Saved Scenarios
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pick any two scenarios from your cloud database to compare service models, monthly costs, elasticity waste, and break-even timelines side by side.
        </p>
      </div>

      {dbError ? (
        <div className="card p-8 text-center">
          <Database className="mx-auto h-10 w-10 text-amber-500" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Cloud Database Not Configured
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-600">
            {dbError}
          </p>
        </div>
      ) : (
        <CompareClient scenarios={scenarios} initialA={a} initialB={b} />
      )}
    </div>
  );
}
