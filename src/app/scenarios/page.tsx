import type { SavedScenario } from "@/lib/types";
import Link from "next/link";
import { Database, Plus } from "lucide-react";
import { DatabaseConfigError, listScenarios } from "@/lib/db";
import { ScenariosListClient } from "@/components/ScenariosListClient";

export const dynamic = "force-dynamic";

export default async function ScenariosPage() {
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Saved Scenarios
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Stored in cloud Postgres. Each scenario has a permanent shareable URL at{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">
              /scenario/&#123;id&#125;
            </code>
            .
          </p>
        </div>

        <Link href="/" className="btn-primary">
          <Plus className="h-4 w-4" />
          New Scenario
        </Link>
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
          <p className="mt-3 text-xs text-slate-500">
            Set <code className="rounded bg-slate-100 px-1.5 py-0.5">DATABASE_URL</code> in your{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5">.env.local</code> or Vercel Environment Variables.
          </p>
        </div>
      ) : (
        <ScenariosListClient initialScenarios={scenarios} />
      )}
    </div>
  );
}
