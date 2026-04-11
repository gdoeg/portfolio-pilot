"use client";

import { useCallback, useEffect, useState } from "react";
import StatsCard from "@/components/dashboard/StatsCard";
import PortfolioSummary from "@/components/dashboard/PortfolioSummary";
import PortfolioHoldings from "@/components/dashboard/PortfolioHoldings";
import PortfolioChart from "@/components/charts/PortfolioChart";
import AllocationChart from "@/components/charts/AllocationChart";
import TransactionForm from "@/components/transactions/TransactionForm";
import { ChartColumn, DollarSign, Trophy, Wallet } from "lucide-react";

import { FadeIn, FadeInStagger } from "@/components/ui/motion";
import { portfolios, Portfolio, PortfolioPerformance, HoldingPerformance } from "@/lib/apiClient";

function fmtUsd(value: number | null): string {
  if (value === null) return "$—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function DashboardPage() {
  const [portfolioList, setPortfolioList] = useState<Portfolio[]>([]);
  const [performances, setPerformances] = useState<PortfolioPerformance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await portfolios.list();
      setPortfolioList(list);

      if (list.length > 0) {
        const perfResults = await Promise.allSettled(
          list.map((p) => portfolios.getPerformance(p.id))
        );
        const resolved = perfResults
          .filter((r): r is PromiseFulfilledResult<PortfolioPerformance> => r.status === "fulfilled")
          .map((r) => r.value);
        setPerformances(resolved);
      } else {
        setPerformances([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load portfolios");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData, refreshKey]);

  const handleTransactionSuccess = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  // Aggregate performance across all portfolios
  const allHoldings: HoldingPerformance[] = performances.flatMap((p) => p.holdings);
  const totalInvested = performances.reduce((sum, p) => sum + p.totals.total_invested, 0);
  const totalCurrentValue = performances.every((p) => p.totals.total_current_value !== null)
    ? performances.reduce((sum, p) => sum + (p.totals.total_current_value ?? 0), 0)
    : null;
  const totalPnl = performances.every((p) => p.totals.total_unrealized_gain_loss !== null)
    ? performances.reduce((sum, p) => sum + (p.totals.total_unrealized_gain_loss ?? 0), 0)
    : null;

  const stats = [
    {
      title: "Total Portfolios",
      value: isLoading ? "—" : String(portfolioList.length),
      icon: <Wallet className="size-5" />,
    },
    {
      title: "Total Portfolio Value",
      value: isLoading ? "—" : fmtUsd(totalCurrentValue ?? (totalInvested || null)),
      icon: <DollarSign className="size-5" />,
    },
    {
      title: "Total Invested",
      value: isLoading ? "—" : fmtUsd(totalInvested || null),
      icon: <ChartColumn className="size-5" />,
    },
    {
      title: "Unrealized P&L",
      value: isLoading ? "—" : fmtUsd(totalPnl),
      icon: <Trophy className="size-5" />,
    },
  ];

  const summaryPortfolios = portfolioList.map((p) => ({
    id: p.id,
    name: p.name,
    value: "$—",
    change: 0,
    assetCount: 0,
  }));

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

      {error && (
        <FadeIn>
          <p className="text-sm text-red-400">{error}</p>
        </FadeIn>
      )}

      <FadeInStagger className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3 lg:gap-3 xl:grid-cols-4 2xl:grid-cols-4 2xl:gap-5">
        {stats.map((s) => (
          <div key={s.title} className="h-full w-full">
            <StatsCard {...s} />
          </div>
        ))}
      </FadeInStagger>

      {/* Transaction form + portfolio summary side by side */}
      <div className="grid gap-3 sm:gap-3 lg:grid-cols-3 lg:gap-3 2xl:gap-5">
        <div className="h-full w-full lg:col-span-1">
          <TransactionForm portfolios={portfolioList} onSuccess={handleTransactionSuccess} />
        </div>
        <div className="h-full w-full lg:col-span-2">
          {isLoading ? (
            <div className="flex h-full items-center justify-center rounded-[28px] border border-white/10 bg-white/4 px-6 py-10 text-center backdrop-blur-xl">
              <p className="text-sm text-slate-400">Loading portfolios…</p>
            </div>
          ) : (
            <PortfolioSummary portfolios={summaryPortfolios} />
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:gap-3 lg:grid-cols-3 lg:gap-3 2xl:gap-5">
        <div className="h-full w-full lg:col-span-2">
          <PortfolioChart />
        </div>
        <div className="h-full w-full">
          <AllocationChart />
        </div>
      </div>

      {/* Holdings table */}
      {isLoading ? (
        <FadeIn>
          <div className="rounded-[28px] border border-white/10 bg-white/4 px-6 py-10 text-center backdrop-blur-xl">
            <p className="text-sm text-slate-400">Loading holdings…</p>
          </div>
        </FadeIn>
      ) : (
        <PortfolioHoldings holdings={allHoldings} />
      )}
    </div>
  );
}
