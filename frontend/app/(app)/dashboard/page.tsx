import StatsCard from "@/components/dashboard/StatsCard";
import PortfolioSummary from "@/components/dashboard/PortfolioSummary";
import PortfolioChart from "@/components/charts/PortfolioChart";
import AllocationChart from "@/components/charts/AllocationChart";
import { ChartColumn, DollarSign, Trophy, Wallet } from "lucide-react";

import { FadeIn, FadeInStagger } from "@/components/ui/motion";

// TODO: Replace with real data fetched via apiClient.dashboard.getStats()
const PLACEHOLDER_STATS = [
  { title: "Total Portfolio Value", value: "$79,340.00", change: 2.4, icon: <DollarSign className="size-5" /> },
  { title: "Today's Gain/Loss", value: "+$1,820.00", change: 2.34, icon: <ChartColumn className="size-5" /> },
  { title: "Total Return", value: "+$14,220.00", change: 21.8, icon: <Trophy className="size-5" /> },
  { title: "Open Positions", value: "25", icon: <Wallet className="size-5" /> },
];

export default function DashboardPage() {
  return (
    <div className="space-y-5 sm:space-y-6 2xl:space-y-8">
      <FadeIn>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl 2xl:text-4xl">Dashboard</h1>
            <p className="mt-2 text-base leading-5 text-slate-400 md:text-base 2xl:text-[15px] 2xl:leading-6">
              A premium overview of portfolio value, performance, and concentration risk.
            </p>
          </div>
        </div>
      </FadeIn>

      <FadeInStagger className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3 lg:gap-3 xl:grid-cols-4 2xl:grid-cols-4 2xl:gap-5">
        {PLACEHOLDER_STATS.map((s) => (
          <div key={s.title} className="h-full w-full">
            <StatsCard {...s} />
          </div>
        ))}
      </FadeInStagger>

      <div className="grid gap-3 sm:gap-3 lg:grid-cols-3 lg:gap-3 2xl:gap-5">
        <div className="h-full w-full lg:col-span-2">
          <PortfolioChart />
        </div>
        <div className="h-full w-full">
          <AllocationChart />
        </div>
      </div>

      {/* Portfolio list */}
      <PortfolioSummary />
    </div>
  );
}
