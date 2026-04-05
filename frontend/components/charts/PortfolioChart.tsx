"use client";

// TODO: Replace placeholder with real chart library (e.g. Recharts or Chart.js)
// TODO: Fetch real time-series data from GET /api/portfolio/:id/performance

interface DataPoint {
  date: string;
  value: number;
}

interface PortfolioChartProps {
  data?: DataPoint[];
  title?: string;
}

const PLACEHOLDER_DATA: DataPoint[] = [
  { date: "Oct", value: 38000 },
  { date: "Nov", value: 41200 },
  { date: "Dec", value: 39800 },
  { date: "Jan", value: 44100 },
  { date: "Feb", value: 47300 },
  { date: "Mar", value: 45900 },
  { date: "Apr", value: 49200 },
];

export default function PortfolioChart({
  data = PLACEHOLDER_DATA,
  title = "Portfolio Value",
}: PortfolioChartProps) {
  const max = Math.max(...data.map((d) => d.value));
  const min = Math.min(...data.map((d) => d.value));

  return (
    <div className="rounded-xl border border-[#1e2d45] bg-[#0f1829] p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold text-white">{title}</h2>
        {/* TODO: Add timeframe selector (1W / 1M / 3M / 1Y / All) */}
        <div className="flex gap-1 text-xs">
          {["1W", "1M", "3M", "1Y"].map((t) => (
            <button
              key={t}
              className="rounded px-2 py-1 text-slate-400 transition hover:bg-[#1e2d45] hover:text-white"
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Placeholder bar chart */}
      <div className="flex h-40 items-end gap-2">
        {data.map((d) => {
          const height = ((d.value - min) / (max - min)) * 100;
          return (
            <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t bg-emerald-500/60 transition-all hover:bg-emerald-400"
                style={{ height: `${Math.max(height, 8)}%` }}
                title={`$${d.value.toLocaleString()}`}
              />
              <span className="text-xs text-slate-500">{d.date}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
