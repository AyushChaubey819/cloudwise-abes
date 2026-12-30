"use client";

import { formatHour } from "@/lib/format";

interface TrafficCurveEditorProps {
  values: number[];
  onChange: (next: number[]) => void;
}

export function TrafficCurveEditor({ values, onChange }: TrafficCurveEditorProps) {
  const maxVal = Math.max(...values, 1);

  const handleCellChange = (hour: number, raw: string) => {
    const parsed = raw === "" ? 0 : Math.max(0, Number(raw));
    if (!Number.isFinite(parsed)) return;
    const next = [...values];
    next[hour] = parsed;
    onChange(next);
  };

  const scaleCurve = (factor: number) => {
    onChange(values.map((v) => Math.max(0, Math.round(v * factor))));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-slate-700">
            24-Hour Traffic Curve (requests / second)
          </p>
          <p className="text-xs text-slate-500">
            Edit any hour (00:00–23:00) directly or use the quick scalers.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scaleCurve(0.5)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            ×0.5
          </button>
          <button
            type="button"
            onClick={() => scaleCurve(1.5)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            ×1.5
          </button>
          <button
            type="button"
            onClick={() => scaleCurve(2)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            ×2
          </button>
        </div>
      </div>

      {/* Mini sparkline preview */}
      <div className="flex h-20 items-end gap-1 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
        {values.map((v, hour) => {
          const heightPct = Math.max(4, Math.round((v / maxVal) * 100));
          return (
            <div
              key={hour}
              className="group relative flex flex-1 flex-col items-center justify-end h-full"
              title={`${formatHour(hour)}: ${v} req/s`}
            >
              <div
                className="w-full rounded-t bg-indigo-500 transition-all group-hover:bg-indigo-600"
                style={{ height: `${heightPct}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* 24 hourly numeric inputs */}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
        {values.map((v, hour) => (
          <label
            key={hour}
            className="flex flex-col rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/30"
          >
            <span className="font-medium text-slate-500">{formatHour(hour)}</span>
            <input
              type="number"
              min={0}
              max={1000000}
              value={v}
              onChange={(e) => handleCellChange(hour, e.target.value)}
              className="mt-0.5 w-full bg-transparent text-xs font-semibold text-slate-900 outline-none"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
