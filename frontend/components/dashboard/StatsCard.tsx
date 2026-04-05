import Badge from "@/components/ui/Badge";

interface StatsCardProps {
  title: string;
  value: string;
  change?: number; // percentage, e.g. 2.4 means +2.4%
  icon?: string;
  // TODO: Add sparkline data prop for mini chart
}

export default function StatsCard({ title, value, change, icon }: StatsCardProps) {
  const isPositive = change !== undefined && change >= 0;
  const isNegative = change !== undefined && change < 0;

  return (
    <div className="rounded-xl border border-[#1e2d45] bg-[#0f1829] p-5">
      <div className="mb-4 flex items-start justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        {icon && <span className="text-xl">{icon}</span>}
      </div>
      <p className="text-2xl font-bold tracking-tight text-white">{value}</p>
      {change !== undefined && (
        <div className="mt-2">
          <Badge variant={isPositive ? "success" : isNegative ? "danger" : "default"}>
            {isPositive ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
          </Badge>
          <span className="ml-2 text-xs text-slate-500">vs last month</span>
        </div>
      )}
    </div>
  );
}
