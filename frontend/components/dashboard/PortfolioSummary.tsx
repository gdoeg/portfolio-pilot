import Link from "next/link";
import Badge from "@/components/ui/Badge";

interface Portfolio {
  id: string;
  name: string;
  value: string;
  change: number;
  assetCount: number;
}

interface PortfolioSummaryProps {
  portfolios: Portfolio[];
}

// TODO: Fetch real portfolio data via API client
const PLACEHOLDER_PORTFOLIOS: Portfolio[] = [
  { id: "1", name: "Growth Portfolio", value: "$48,320.00", change: 3.2, assetCount: 12 },
  { id: "2", name: "Dividend Income", value: "$21,150.00", change: -0.8, assetCount: 8 },
  { id: "3", name: "Crypto Basket", value: "$9,870.00", change: 6.1, assetCount: 5 },
];

export default function PortfolioSummary({
  portfolios = PLACEHOLDER_PORTFOLIOS,
}: Partial<PortfolioSummaryProps>) {
  return (
    <div className="rounded-xl border border-[#1e2d45] bg-[#0f1829] p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold text-white">My Portfolios</h2>
        {/* TODO: Link to create new portfolio page */}
        <button className="text-xs text-emerald-400 hover:underline">+ New</button>
      </div>

      <div className="divide-y divide-[#1e2d45]">
        {portfolios.map((p) => (
          <Link
            key={p.id}
            href={`/portfolio/${p.id}`}
            className="flex items-center justify-between py-3 transition hover:opacity-80"
          >
            <div>
              <p className="text-sm font-medium text-white">{p.name}</p>
              <p className="text-xs text-slate-500">{p.assetCount} assets</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-white">{p.value}</p>
              <Badge variant={p.change >= 0 ? "success" : "danger"}>
                {p.change >= 0 ? "▲" : "▼"} {Math.abs(p.change).toFixed(1)}%
              </Badge>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
