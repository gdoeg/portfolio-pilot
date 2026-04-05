import StatsCard from "@/components/dashboard/StatsCard";
import PortfolioSummary from "@/components/dashboard/PortfolioSummary";
import PortfolioChart from "@/components/charts/PortfolioChart";
import AllocationChart from "@/components/charts/AllocationChart";

// TODO: Replace with real data fetched via apiClient.dashboard.getStats()
const PLACEHOLDER_STATS = [
  { title: "Total Portfolio Value", value: "$79,340.00", change: 2.4, icon: "💰" },
  { title: "Today's Gain/Loss", value: "+$1,820.00", change: 2.34, icon: "📈" },
  { title: "Total Return", value: "+$14,220.00", change: 21.8, icon: "🏆" },
  { title: "Open Positions", value: "25", icon: "📋" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-400">
          Overview of your entire portfolio
        </p>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PLACEHOLDER_STATS.map((s) => (
          <StatsCard key={s.title} {...s} />
        ))}
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PortfolioChart />
        </div>
        <AllocationChart />
      </div>

      {/* Portfolio list */}
      <PortfolioSummary />
    </div>
  );
}
