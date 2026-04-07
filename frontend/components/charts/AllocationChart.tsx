"use client";

// TODO: Replace placeholder with real pie/donut chart (e.g. Recharts PieChart)
// TODO: Fetch allocation data from GET /api/portfolios/:id/allocation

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
    <div className="rounded-xl border border-[#1e2d45] bg-[#0f1829] p-5">
      <h2 className="mb-4 font-semibold text-white">Asset Allocation</h2>

      {/* TODO: Replace with actual donut chart */}
      <div className="space-y-3">
        {data.map((item) => (
          <div key={item.label}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-slate-300">{item.label}</span>
              <span className="font-medium text-white">{item.percentage}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#1e2d45]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${item.percentage}%`,
                  backgroundColor: item.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
