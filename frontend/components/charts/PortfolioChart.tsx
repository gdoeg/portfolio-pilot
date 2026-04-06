"use client";

// TODO: Replace placeholder with real chart library (e.g. Recharts or Chart.js)
// TODO: Fetch real time-series data from GET /portfolios/:id/performance

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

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
  const max = data.length > 0 ? Math.max(...data.map((d) => d.value)) : 0;
  const min = data.length > 0 ? Math.min(...data.map((d) => d.value)) : 0;
  // When all values are equal (or there is only one point), max === min and the
  // range is 0. Avoid division by zero by treating this as a flat line at 50%.
  const range = max - min;

  function barHeight(value: number): number {
    if (data.length === 0) return 0;
    if (range === 0) return 50;
    return Math.max(((value - min) / range) * 100, 8);
  }

  return (
    <Card glow className="h-full w-full">
      <CardHeader className="flex-row items-center justify-between gap-3 px-4 pt-4 md:px-6 md:pt-6 2xl:px-8 2xl:pt-8">
        <CardTitle className="text-lg md:text-xl 2xl:text-2xl">{title}</CardTitle>
        <div className="flex gap-2 text-xs md:text-sm 2xl:text-sm">
          {["1W", "1M", "3M", "1Y"].map((t) => (
            <Button key={t} variant={t === "1Y" ? "secondary" : "ghost"} size="xs">
              {t}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-4 md:px-6 md:pb-6 2xl:px-8 2xl:pb-8">
        <div className="flex min-h-[280px] w-full items-end gap-2.5 rounded-[24px] border border-white/10 bg-slate-950/40 p-3 md:min-h-[360px] md:gap-3 md:p-4 2xl:min-h-[440px] 2xl:gap-4 2xl:p-6">
          {data.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
              No data available
            </div>
          ) : (
            data.map((d) => (
              <div key={d.date} className="flex h-full flex-1 flex-col items-center gap-1 md:gap-1.5">
                <div
                  className="h-full w-full rounded-t-[18px] bg-[linear-gradient(180deg,rgba(56,189,248,0.95),rgba(124,58,237,0.78))] shadow-[0_14px_32px_rgba(59,130,246,0.22)] transition-all duration-300 hover:brightness-110"
                  style={{ height: `${barHeight(d.value)}%` }}
                  title={`$${d.value.toLocaleString()}`}
                />
                <span className="mt-1.5 text-[11px] uppercase tracking-[0.18em] text-slate-500 md:text-xs 2xl:text-sm">{d.date}</span>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
