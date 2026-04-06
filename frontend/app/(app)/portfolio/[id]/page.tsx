import HoldingRow from "@/components/portfolio/HoldingRow";
import PortfolioChart from "@/components/charts/PortfolioChart";
import AllocationChart from "@/components/charts/AllocationChart";
import Badge from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { FadeIn } from "@/components/ui/motion";

// TODO: Replace with real data fetched via apiClient.portfolios.get(id) and getHoldings(id)
const PLACEHOLDER_HOLDINGS = [
  { symbol: "AAPL", name: "Apple Inc.", quantity: 20, price: "$175.43", value: "$3,508.60", change: 1.2, allocation: 7.3 },
  { symbol: "MSFT", name: "Microsoft Corp.", quantity: 15, price: "$412.10", value: "$6,181.50", change: 0.5, allocation: 12.8 },
  { symbol: "NVDA", name: "NVIDIA Corp.", quantity: 8, price: "$875.20", value: "$7,001.60", change: 4.7, allocation: 14.5 },
  { symbol: "BTC", name: "Bitcoin", quantity: 0.12, price: "$68,400.00", value: "$8,208.00", change: -2.1, allocation: 17.0 },
  { symbol: "TSLA", name: "Tesla Inc.", quantity: 25, price: "$183.90", value: "$4,597.50", change: -0.8, allocation: 9.5 },
];

interface PortfolioDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PortfolioDetailPage({ params }: PortfolioDetailPageProps) {
  const { id } = await params;

  return (
    <div className="space-y-5 sm:space-y-6">
      <FadeIn>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl">Growth Portfolio</h1>
              <Badge variant="success">▲ 3.2%</Badge>
            </div>
            <p className="mt-2 text-base leading-5 text-slate-400 sm:text-base">Portfolio ID: {id}</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button variant="primary" size="sm" className="w-full sm:w-auto">+ Add holding</Button>
            <Button variant="secondary" size="sm" className="w-full sm:w-auto">Edit</Button>
          </div>
        </div>
      </FadeIn>

      <div className="grid gap-3 sm:grid-cols-3 sm:gap-3">
        {[
          { label: "Total Value", value: "$48,320.00" },
          { label: "Total Gain", value: "+$8,120.00" },
          { label: "Holdings", value: "12" },
        ].map((s) => (
          <Card key={s.label} interactive glow>
            <CardContent className="pb-4 pt-4">
              <p className="text-sm text-slate-400">{s.label}</p>
              <p className="mt-2 text-2xl font-semibold text-white sm:text-2xl">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:gap-3 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PortfolioChart title="Portfolio Performance" />
        </div>
        <AllocationChart />
      </div>

      <Card glow>
        <CardHeader className="gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Holdings</CardTitle>
          <div className="w-full sm:max-w-xs">
            <Input type="search" placeholder="Search holdings..." />
          </div>
        </CardHeader>

        <CardContent className="px-0 pb-0">
          <div className="overflow-x-auto">
            <table className="min-w-180 w-full">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-[0.18em] text-slate-500">
                  <th className="py-3.5 pl-4 pr-3 font-medium">Asset</th>
                  <th className="px-3 py-3.5 text-right font-medium">Qty</th>
                  <th className="px-3 py-3.5 text-right font-medium">Price</th>
                  <th className="px-3 py-3.5 text-right font-medium">Value</th>
                  <th className="px-3 py-3.5 text-right font-medium">Change</th>
                  <th className="px-3 py-3.5 pr-4 text-right font-medium">Alloc.</th>
                </tr>
              </thead>
              <tbody>
                {PLACEHOLDER_HOLDINGS.map((h) => (
                  <HoldingRow key={h.symbol} {...h} />
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
