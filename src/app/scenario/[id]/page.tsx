import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, GitCompareArrows, Database } from "lucide-react";
import { DatabaseConfigError, getScenarioById } from "@/lib/db";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { CopyUrlButton } from "@/components/CopyUrlButton";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let scenario = null;
  let dbError: string | null = null;

  try {
    scenario = await getScenarioById(id);
  } catch (err) {
    if (err instanceof DatabaseConfigError) {
      dbError = err.message;
    } else {
      throw err;
    }
  }

  if (dbError) {
    return (
      <div className="card mx-auto max-w-2xl p-8 text-center">
        <Database className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">
          Database Not Configured
        </h1>
        <p className="mt-2 text-sm text-slate-600">{dbError}</p>
        <Link href="/" className="btn-primary mt-5">
          Back to Advisor
        </Link>
      </div>
    );
  }

  if (!scenario) {
    notFound();
  }

  const createdDate = new Date(scenario.createdAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All saved scenarios
          </Link>
          <h1 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {scenario.name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> Saved {createdDate}
            </span>
            <span>ID: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">{scenario.id}</code></span>
            <span>{scenario.workload.users} users</span>
            <span>{scenario.workload.storageGb} GB storage</span>
            <span>{scenario.workload.dataOutGb} GB transfer</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CopyUrlButton />
          <Link
            href={`/compare?a=${scenario.id}`}
            className="btn-primary"
          >
            <GitCompareArrows className="h-4 w-4" />
            Compare with another
          </Link>
        </div>
      </div>

      <ResultsDashboard estimate={scenario.estimate} />
    </div>
  );
}
