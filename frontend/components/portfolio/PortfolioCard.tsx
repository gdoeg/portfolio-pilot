import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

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
      <Card interactive glow className="h-full">
        <CardContent className="pb-5 pt-5">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-semibold text-white transition group-hover:text-sky-100">
              {name}
            </h3>
            {description && (
              <p className="mt-1 text-xs text-slate-500">{description}</p>
            )}
          </div>
          <Badge variant={change >= 0 ? "success" : "danger"}>
            {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
          </Badge>
        </div>

        <p className="text-3xl font-semibold tracking-tight text-white">{totalValue}</p>

        <p className="mt-3 text-xs uppercase tracking-[0.18em] text-slate-500">{assetCount} holdings</p>
        </CardContent>
      </Card>
    </Link>
  );
}
