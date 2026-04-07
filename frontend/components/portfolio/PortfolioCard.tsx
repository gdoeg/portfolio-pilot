import Link from "next/link";
import Badge from "@/components/ui/Badge";

interface PortfolioCardProps {
  id: string;
  name: string;
  totalValue: string;
  change: number;
  assetCount: number;
  description?: string;
}

// TODO: Make interactive – add hover actions (edit, delete)
export default function PortfolioCard({
  id,
  name,
  totalValue,
  change,
  assetCount,
  description,
}: PortfolioCardProps) {
  return (
    <Link href={`/portfolio/${id}`}>
      <div className="group rounded-xl border border-[#1e2d45] bg-[#0f1829] p-5 transition hover:border-emerald-400/50 hover:shadow-lg hover:shadow-emerald-400/5">
        <div className="mb-3 flex items-start justify-between">
          <div>
            <h3 className="font-semibold text-white group-hover:text-emerald-400 transition">
              {name}
            </h3>
            {description && (
              <p className="mt-0.5 text-xs text-slate-500">{description}</p>
            )}
          </div>
          <Badge variant={change >= 0 ? "success" : "danger"}>
            {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
          </Badge>
        </div>

        <p className="text-2xl font-bold tracking-tight text-white">{totalValue}</p>

        <p className="mt-3 text-xs text-slate-500">{assetCount} holdings</p>
      </div>
    </Link>
  );
}
