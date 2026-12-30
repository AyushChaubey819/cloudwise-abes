import Link from "next/link";
import { BookOpen, Cpu, SlidersHorizontal, ArrowLeft } from "lucide-react";
import { ABES_CLOUD_RATE_CARD, SYSTEM_PARAMETERS } from "@/config/cloudwise";
import { RECOMMENDATION_RULES } from "@/lib/recommender";
import { formatInr } from "@/lib/format";

export default function HowWeDecidePage() {
  const serviceRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "Service Model"
  );
  const deploymentRules = RECOMMENDATION_RULES.filter(
    (r) => r.category === "Deployment Model"
  );
  const rc = ABES_CLOUD_RATE_CARD;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Advisor
        </Link>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          How We Decide
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          Every recommendation rule, system parameter, and ABES Cloud rate card value is listed transparently below and lives in{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
            src/config/cloudwise.ts
          </code>{" "}
          and{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
            src/lib/recommender.ts
          </code>
          .
        </p>
      </div>

      {/* System Parameters */}
      <section className="card p-6">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">System Parameters</h2>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Target Utilisation</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {Math.round(SYSTEM_PARAMETERS.targetUtilisation * 100)}%
            </p>
            <p className="text-xs text-slate-500">per instance</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Minimum Instances</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {SYSTEM_PARAMETERS.minInstances}
            </p>
            <p className="text-xs text-slate-500">running at every hour</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">Scale-Up Delay</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {SYSTEM_PARAMETERS.scaleUpDelayHours} hour
            </p>
            <p className="text-xs text-slate-500">new instance serves from next hour</p>
          </div>
        </div>
        <p className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
          <strong>Scaling formula:</strong>{" "}
          <code>
            instances needed in an hour = max(minInstances, ceil(req/s ÷ (instanceCapacity × targetUtilisation)))
          </code>
        </p>
      </section>

      {/* Recommendation Rules */}
      <section className="card p-6 space-y-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Recommendation Engine Rules (Evaluated Top to Bottom)
          </h2>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Service Model Rules (IaaS / PaaS / SaaS)
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2 pr-3">Rule</th>
                  <th className="py-2 px-3">Condition</th>
                  <th className="py-2 px-3">Result</th>
                  <th className="py-2 pl-3">Why</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {serviceRules.map((rule) => (
                  <tr key={rule.id}>
                    <td className="py-3 pr-3 font-mono text-xs font-bold text-indigo-700">
                      {rule.id}
                    </td>
                    <td className="py-3 px-3 text-slate-800">{rule.condition}</td>
                    <td className="py-3 px-3">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {rule.outcome}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-xs text-slate-600">{rule.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
            Deployment Model Rules (Public / Private / Hybrid / Community)
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2 pr-3">Rule</th>
                  <th className="py-2 px-3">Condition</th>
                  <th className="py-2 px-3">Result</th>
                  <th className="py-2 pl-3">Why</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {deploymentRules.map((rule) => (
                  <tr key={rule.id}>
                    <td className="py-3 pr-3 font-mono text-xs font-bold text-violet-700">
                      {rule.id}
                    </td>
                    <td className="py-3 px-3 text-slate-800">{rule.condition}</td>
                    <td className="py-3 px-3">
                      <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                        {rule.outcome}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-xs text-slate-600">{rule.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="card p-6">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-bold text-slate-900">
            ABES Cloud Rate Card (Fictional)
          </h2>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <th className="py-2.5 pr-4">Option</th>
                <th className="py-2.5 px-4">Price</th>
                <th className="py-2.5 pl-4">Capacity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.values(rc.iaasVms).map((vm) => (
                <tr key={vm.id}>
                  <td className="py-2.5 pr-4 font-medium text-slate-900">
                    {vm.label} ({vm.specs})
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">
                    {formatInr(vm.hourlyRateInr)} per hour
                  </td>
                  <td className="py-2.5 pl-4 text-slate-700">{vm.capacityRps} req/s</td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  Reserved IaaS (any size)
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  40% off, charged for all 720 hours of the month
                </td>
                <td className="py-2.5 pl-4 text-slate-700">Same as on-demand</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  {rc.paas.label}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatInr(rc.paas.hourlyRateInr)} per hour, scales 1 at a time
                </td>
                <td className="py-2.5 pl-4 text-slate-700">{rc.paas.capacityRps} req/s</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  {rc.saas.label}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatInr(rc.saas.pricePerUserPerMonthInr)} per user per month
                </td>
                <td className="py-2.5 pl-4 text-slate-700">Unlimited</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">
                  {rc.onPremise.label}
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  ₹2,40,000 one-time over 36 months + ₹3,000/mo power &amp; upkeep
                </td>
                <td className="py-2.5 pl-4 text-slate-700">
                  {rc.onPremise.capacityRps} req/s
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">Storage</td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatInr(rc.storage.pricePerGbMonthInr)} per GB-month
                </td>
                <td className="py-2.5 pl-4 text-slate-500">—</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-slate-900">Data transfer out</td>
                <td className="py-2.5 px-4 text-slate-700">
                  {formatInr(rc.dataTransferOut.pricePerGbInr)} per GB
                </td>
                <td className="py-2.5 pl-4 text-slate-500">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
