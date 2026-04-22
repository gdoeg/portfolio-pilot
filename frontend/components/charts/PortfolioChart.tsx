"use client";

// TODO: Replace placeholder with real chart library (e.g. Recharts or Chart.js)
// TODO: Fetch real time-series data from GET /portfolios/:id/performance

import { useMemo, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface DataPoint {
  date: string | number;
  value: number;
}

interface PortfolioChartProps {
  data?: DataPoint[];
  title?: string;
  isLoading?: boolean;
  error?: string | null;
  initialRange?: TimeRange;
}

type TimeRange = "1W" | "1M" | "3M" | "1Y";

const RANGE_DAYS: Record<TimeRange, number> = {
  "1W": 7,
  "1M": 30,
  "3M": 90,
  "1Y": 365,
};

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
  isLoading = false,
  error = null,
  initialRange = "1Y",
}: PortfolioChartProps) {
  const [selectedRange, setSelectedRange] = useState<TimeRange>(initialRange);

  const normalizedData = useMemo(() => {
    return data
      .map((point) => {
        const date = typeof point.date === "number" ? point.date : new Date(point.date).getTime();
        return { date, value: point.value };
      })
      .filter((point) => Number.isFinite(point.date) && Number.isFinite(point.value))
      .sort((a, b) => a.date - b.date);
  }, [data]);

  const filteredData = useMemo(() => {
    if (normalizedData.length === 0) return [];

    const latest = normalizedData[normalizedData.length - 1].date;
    const cutoff = latest - RANGE_DAYS[selectedRange] * 24 * 60 * 60 * 1000;
    const rangeSlice = normalizedData.filter((point) => point.date >= cutoff);

    return rangeSlice.length > 1 ? rangeSlice : normalizedData;
  }, [normalizedData, selectedRange]);

  const chartModel = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        path: "",
        points: [] as Array<{ x: number; y: number; value: number; date: number }>,
        xTicks: [] as Array<{ x: number; label: string }>,
      };
    }

    const width = 1000;
    const height = 320;
    const paddingX = 24;
    const paddingTop = 20;
    const paddingBottom = 28;
    const innerWidth = width - paddingX * 2;
    const innerHeight = height - paddingTop - paddingBottom;

    const minDate = filteredData[0].date;
    const maxDate = filteredData[filteredData.length - 1].date;
    const minValue = Math.min(...filteredData.map((d) => d.value));
    const maxValue = Math.max(...filteredData.map((d) => d.value));
    const valueRange = maxValue - minValue;

    const points = filteredData.map((point, index) => {
      const x =
        maxDate === minDate
          ? paddingX + (innerWidth * index) / Math.max(filteredData.length - 1, 1)
          : paddingX + ((point.date - minDate) / (maxDate - minDate)) * innerWidth;

      const y =
        valueRange === 0
          ? paddingTop + innerHeight / 2
          : paddingTop + (1 - (point.value - minValue) / valueRange) * innerHeight;

      return {
        x,
        y,
        value: point.value,
        date: point.date,
      };
    });

    const path = points
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
      .join(" ");

    const tickCount = 6;
    const xTicks = Array.from({ length: tickCount }, (_, index) => {
      const idx = Math.round((index / (tickCount - 1)) * (points.length - 1));
      const point = points[idx];

      const label = new Date(point.date).toLocaleDateString("en-US", {
        month: "short",
        day: selectedRange === "1W" ? "numeric" : undefined,
      });

      return {
        x: point.x,
        label,
      };
    });

    return {
      path,
      points,
      xTicks,
    };
  }, [filteredData, selectedRange]);

  return (
    <Card glow className="h-full w-full">
      <CardHeader className="flex-row items-center justify-between gap-3 px-4 pt-4 md:px-6 md:pt-6 2xl:px-8 2xl:pt-8">
        <CardTitle className="text-lg md:text-xl 2xl:text-2xl">{title}</CardTitle>
        <div className="flex gap-2 text-xs md:text-sm 2xl:text-sm">
          {["1W", "1M", "3M", "1Y"].map((t) => (
            <Button
              key={t}
              variant={t === selectedRange ? "secondary" : "ghost"}
              size="xs"
              onClick={() => setSelectedRange(t as TimeRange)}
            >
              {t}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="px-4 pb-4 md:px-6 md:pb-6 2xl:px-8 2xl:pb-8">
        <div className="flex min-h-70 w-full flex-col rounded-[24px] border border-white/10 bg-slate-950/40 p-3 md:min-h-90 md:p-4 2xl:min-h-110 2xl:p-6">
          {isLoading ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">Loading chart...</div>
          ) : error ? (
            <div className="flex flex-1 items-center justify-center text-sm text-red-300">{error}</div>
          ) : chartModel.points.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
              No data available
            </div>
          ) : (
            <>
              <div className="relative h-60 w-full md:h-80 2xl:h-95">
                <svg viewBox="0 0 1000 320" className="h-full w-full" role="img" aria-label="Portfolio performance">
                  <defs>
                    <linearGradient id="portfolio-line" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#22d3ee" />
                      <stop offset="100%" stopColor="#60a5fa" />
                    </linearGradient>
                  </defs>

                  <path
                    d={chartModel.path}
                    fill="none"
                    stroke="url(#portfolio-line)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {chartModel.points.length <= 2
                    ? chartModel.points.map((point, index) => (
                        <circle
                          key={`${point.date}-${index}`}
                          cx={point.x}
                          cy={point.y}
                          r="5"
                          fill="#7dd3fc"
                        />
                      ))
                    : null}
                </svg>
              </div>

              <div className="mt-2 grid grid-cols-6 text-[11px] uppercase tracking-[0.14em] text-slate-500 md:text-xs">
                {chartModel.xTicks.map((tick, index) => (
                  <span key={`${tick.x}-${index}`} className={index === 0 ? "text-left" : index === 5 ? "text-right" : "text-center"}>
                    {tick.label}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
