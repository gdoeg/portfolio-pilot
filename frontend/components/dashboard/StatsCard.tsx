import Badge from "@/components/ui/Badge";

interface StatsCardProps {
  title: string;
  value: string;
  change?: number; // percentage, e.g. 2.4 means +2.4%
  icon?: string;
  // TODO: Add sparkline data prop for mini chart
}

export default function StatsCard({ title, value, change, icon }: StatsCardProps) {
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const isNeutral = change !== undefined && change === 0;

  return (
<<<<<<< Updated upstream
    <Card interactive glow className="h-full w-full">
      <CardContent className="flex h-full flex-col justify-between p-3.5 md:p-4 2xl:p-5">
        <div className="mb-3 flex items-start justify-between gap-3 md:mb-4 2xl:mb-5">
          <div>
            <p className="text-sm text-slate-400 md:text-sm 2xl:text-base">{title}</p>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-white md:text-2xl">{value}</p>
          </div>
          {icon && (
            <motion.div
              whileHover={{ rotate: 6, scale: 1.06 }}
              className="flex size-9 items-center justify-center rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(124,58,237,0.16),rgba(56,189,248,0.14))] text-sky-100 md:size-10 2xl:size-12"
            >
              {icon}
            </motion.div>
          )}
        </div>
        {change !== undefined && (
          <div className="flex items-center gap-2">
            <Badge variant={isPositive ? "success" : isNegative ? "danger" : "default"}>
              {isPositive && "▲ "}
              {isNegative && "▼ "}
              {isNeutral && "— "}
              {Math.abs(change).toFixed(2)}%
            </Badge>
            <span className="text-xs uppercase tracking-[0.18em] text-slate-500 md:text-sm">vs last month</span>
          </div>
        )}
      </CardContent>
    </Card>
=======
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
>>>>>>> Stashed changes
  );
}
