"use client";

// TODO: Replace placeholder with real pie/donut chart (e.g. Recharts PieChart)
// TODO: Fetch allocation data from GET /api/portfolios/:id/allocation

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface Allocation {
  label: string;
  percentage: number;
  color: string;
}

interface AllocationChartProps {
  data?: Allocation[];
}

const PLACEHOLDER_DATA: Allocation[] = [
  { label: "Equities", percentage: 45, color: "#10b981" },
  { label: "Bonds", percentage: 25, color: "#3b82f6" },
  { label: "Crypto", percentage: 15, color: "#f59e0b" },
  { label: "Cash", percentage: 10, color: "#6b7280" },
  { label: "Other", percentage: 5, color: "#8b5cf6" },
];

export default function AllocationChart({ data = PLACEHOLDER_DATA }: AllocationChartProps) {
  return (
    <Card glow className="h-full w-full">
      <CardHeader className="px-4 pt-4 md:px-6 md:pt-6 2xl:px-8 2xl:pt-8">
        <CardTitle className="text-lg md:text-xl 2xl:text-2xl">Asset Allocation</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 px-4 pb-4 md:space-y-4 md:px-6 md:pb-6 2xl:space-y-5 2xl:px-8 2xl:pb-8">
        {data.length === 0 ? (
          <div className="flex min-h-[120px] items-center justify-center text-sm text-slate-500">
            No allocation data
          </div>
        ) : data.map((item) => (
          <div key={item.label} className="h-full w-full">
            <div className="mb-2 flex justify-between text-xs uppercase tracking-[0.16em] md:text-sm 2xl:text-sm">
              <span className="text-slate-300">{item.label}</span>
              <span className="font-medium text-white">{item.percentage}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/8 md:h-2.5 2xl:h-3">
              <div
                className="h-full w-full rounded-full shadow-[0_0_24px_rgba(56,189,248,0.2)] transition-all"
                style={{
                  width: `${item.percentage}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
