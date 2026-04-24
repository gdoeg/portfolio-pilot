import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

interface Portfolio {
  id: string;
  name: string;
  value: string;
  change: number;
  assetCount: number;
}

interface PortfolioSummaryProps {
  portfolios: Portfolio[];
  onCreate?: () => void | Promise<void>;
  isCreating?: boolean;
  isGuestMode?: boolean;
}

// TODO: Fetch real portfolio data via API client
const PLACEHOLDER_PORTFOLIOS: Portfolio[] = [
  { id: "1", name: "Growth Portfolio", value: "$48,320.00", change: 3.2, assetCount: 12 },
  { id: "2", name: "Dividend Income", value: "$21,150.00", change: -0.8, assetCount: 8 },
  { id: "3", name: "Crypto Basket", value: "$9,870.00", change: 6.1, assetCount: 5 },
];

export default function PortfolioSummary({
  portfolios = PLACEHOLDER_PORTFOLIOS,
  onCreate,
  isCreating = false,
  isGuestMode = false,
}: Partial<PortfolioSummaryProps>) {
  return (
    <Card glow className="h-full w-full">
      <CardHeader className="flex-row items-center justify-between gap-2.5 px-4 pt-4 md:px-5 md:pt-5 2xl:px-6 2xl:pt-6">
        <CardTitle className="text-lg md:text-xl 2xl:text-2xl">My Portfolios</CardTitle>
        <Button
          variant="secondary"
          size="sm"
          onClick={onCreate}
          disabled={isCreating || isGuestMode}
          title={isGuestMode ? "Sign in to create portfolios" : undefined}
        >
          {isCreating ? "Creating..." : "+ New"}
        </Button>
      </CardHeader>

      <CardContent className="space-y-2.5 px-4 pb-4 md:space-y-3 md:px-5 md:pb-5 2xl:px-6 2xl:pb-6">
        {portfolios.map((p) => (
          <Link
            key={p.id}
            href={`/portfolio/${p.id}`}
            className="flex h-full w-full items-center justify-between rounded-[22px] border border-white/8 bg-white/4 px-4 py-2.5 transition hover:border-white/12 hover:bg-white/6 md:px-4 md:py-3 2xl:px-5 2xl:py-4"
          >
            <div>
              <p className="text-base font-medium text-white md:text-base 2xl:text-lg">{p.name}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500 md:text-sm">{p.assetCount} assets</p>
            </div>
            <div className="text-right">
              <p className="text-base font-semibold text-white md:text-base 2xl:text-lg">{p.value}</p>
              <div className="mt-2">
                <Badge variant={p.change >= 0 ? "success" : "danger"}>
                  {p.change >= 0 ? "▲" : "▼"} {Math.abs(p.change).toFixed(1)}%
                </Badge>
              </div>
            </div>
          </Link>
        ))}

        {portfolios.length === 0 && (
          <div className="rounded-[22px] border border-dashed border-white/10 bg-white/3 px-4 py-6 text-center text-sm text-slate-400">
            No portfolios yet. Create one to start tracking trades.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
