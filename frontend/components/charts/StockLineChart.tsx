"use client";

import { StockHistoryPoint } from "@/lib/apiClient";

interface StockLineChartProps {
  data: StockHistoryPoint[];
  isLoading?: boolean;
  error?: string | null;
}

const VIEWBOX_WIDTH = 600;
const VIEWBOX_HEIGHT = 180;
const PAD_X = 4;
const PAD_Y = 10;

export default function StockLineChart({ data, isLoading = false, error = null }: StockLineChartProps) {
  if (isLoading) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-2xl border border-white/10 bg-slate-950/40">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <span aria-hidden="true" className="animate-pulse">●</span>
          <span aria-hidden="true" className="animate-pulse delay-75">●</span>
          <span aria-hidden="true" className="animate-pulse delay-150">●</span>
          <span className="ml-1">Loading chart…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-2xl border border-red-400/20 bg-red-400/10">
        <p className="text-sm text-red-300">{error}</p>
      </div>
    );
  }

  if (data.length < 2) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-2xl border border-white/10 bg-slate-950/40">
        <p className="text-sm text-slate-500">No chart data available.</p>
      </div>
    );
  }

  const prices = data.map((d) => d.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const range = maxPrice - minPrice || 1;

  const plotWidth = VIEWBOX_WIDTH - 2 * PAD_X;
  const plotHeight = VIEWBOX_HEIGHT - 2 * PAD_Y;

  const toX = (i: number) => PAD_X + (i / (data.length - 1)) * plotWidth;
  const toY = (price: number) => PAD_Y + (1 - (price - minPrice) / range) * plotHeight;

  const polylinePoints = data.map((d, i) => `${toX(i)},${toY(d.price)}`).join(" ");
  const areaPoints = `${toX(0)},${VIEWBOX_HEIGHT} ${polylinePoints} ${toX(data.length - 1)},${VIEWBOX_HEIGHT}`;

  const isPositive = data[data.length - 1].price >= data[0].price;
  const lineColor = isPositive ? "#34d399" : "#f87171";
  const gradientId = isPositive ? "stock-gradient-up" : "stock-gradient-down";

  const firstDate = data[0].date;
  const lastDate = data[data.length - 1].date;

  return (
    <div className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-3 pt-3 pb-2">
      <svg
        viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
        preserveAspectRatio="none"
        className="h-[180px] w-full"
        aria-label="Stock price history chart"
        role="img"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={lineColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={areaPoints} fill={`url(#${gradientId})`} />
        <polyline
          points={polylinePoints}
          fill="none"
          stroke={lineColor}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <div className="mt-1.5 flex justify-between text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <span>{firstDate}</span>
        <span>{lastDate}</span>
      </div>
    </div>
  );
}
