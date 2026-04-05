import HoldingRow from "@/components/portfolio/HoldingRow";
import PortfolioChart from "@/components/charts/PortfolioChart";
import AllocationChart from "@/components/charts/AllocationChart";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white">Growth Portfolio</h1>
            {/* TODO: Make name editable */}
            <Badge variant="success">▲ 3.2%</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-400">Portfolio ID: {id}</p>
        </div>
        <div className="flex gap-2">
          {/* TODO: Open add holding modal */}
          <Button variant="primary" size="sm">+ Add holding</Button>
          {/* TODO: Open edit portfolio modal */}
          <Button variant="secondary" size="sm">Edit</Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total Value", value: "$48,320.00" },
          { label: "Total Gain", value: "+$8,120.00" },
          { label: "Holdings", value: "12" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-[#1e2d45] bg-[#0f1829] p-5">
            <p className="text-sm text-slate-400">{s.label}</p>
            <p className="mt-1 text-2xl font-bold text-white">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PortfolioChart title="Portfolio Performance" />
        </div>
        <AllocationChart />
      </div>

      {/* Holdings table */}
      <div className="rounded-xl border border-[#1e2d45] bg-[#0f1829]">
        <div className="flex items-center justify-between border-b border-[#1e2d45] px-5 py-4">
          <h2 className="font-semibold text-white">Holdings</h2>
          {/* TODO: Add search / filter */}
          <input
            type="search"
            placeholder="Search holdings..."
            className="rounded-lg border border-[#1e2d45] bg-[#0a1020] px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-emerald-400"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-3 pl-4 pr-2 font-medium">Asset</th>
                <th className="px-2 py-3 text-right font-medium">Qty</th>
                <th className="px-2 py-3 text-right font-medium">Price</th>
                <th className="px-2 py-3 text-right font-medium">Value</th>
                <th className="px-2 py-3 text-right font-medium">Change</th>
                <th className="px-2 py-3 pr-4 text-right font-medium">Alloc.</th>
              </tr>
            </thead>
            <tbody>
              {PLACEHOLDER_HOLDINGS.map((h) => (
                <HoldingRow key={h.symbol} {...h} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
