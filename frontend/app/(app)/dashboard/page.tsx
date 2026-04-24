"use client";

import { useCallback, useEffect, useState } from "react";
import StatsCard from "@/components/dashboard/StatsCard";
import PortfolioSummary from "@/components/dashboard/PortfolioSummary";
import PortfolioHoldings from "@/components/dashboard/PortfolioHoldings";
import PortfolioChart from "@/components/charts/PortfolioChart";
import AllocationChart from "@/components/charts/AllocationChart";
import TransactionForm from "@/components/transactions/TransactionForm";
import { DollarSign, Landmark, Trophy, Wallet } from "lucide-react";

import { FadeIn, FadeInStagger } from "@/components/ui/motion";
import { auth, portfolios, Portfolio, PortfolioPerformance, HoldingPerformance, UserProfile, transactions } from "@/lib/apiClient";
import { MOCK_PORTFOLIO, MOCK_PORTFOLIO_PERFORMANCE, MOCK_USER_PROFILE } from "@/lib/mockData";
import { useAuth } from "@/context/AuthContext";
import GuestBanner from "@/components/layout/GuestBanner";
import { buildPortfolioPerformanceSeries, PortfolioValuePoint } from "@/lib/portfolioPerformance";
import { getUserFriendlyError } from "@/lib/errors";

function fmtUsd(value: number | null): string {
  if (value === null) return "$—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function DashboardPage() {
  const { token, user } = useAuth();
  const isAuthenticated = Boolean(token || user);

  const [portfolioList, setPortfolioList] = useState<Portfolio[]>([]);
  const [performancesByPortfolioId, setPerformancesByPortfolioId] = useState<Record<string, PortfolioPerformance>>({});
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingPortfolio, setIsCreatingPortfolio] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartError, setChartError] = useState<string | null>(null);
  const [portfolioChartData, setPortfolioChartData] = useState<PortfolioValuePoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const nextPortfolioName = portfolioList.length === 0
    ? "My Portfolio"
    : `Portfolio ${portfolioList.length + 1}`;

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    if (!isAuthenticated) {
      // Use mock/demo data for guest users
      setPortfolioList([MOCK_PORTFOLIO]);
      setPerformancesByPortfolioId({ [MOCK_PORTFOLIO.id]: MOCK_PORTFOLIO_PERFORMANCE });
      setCurrentUser(MOCK_USER_PROFILE);
      setIsLoading(false);
      return;
    }

    try {
      const [list, userData] = await Promise.all([portfolios.list(), auth.me()]);
      setPortfolioList(list);
      setCurrentUser(userData);

      if (list.length > 0) {
        const perfResults = await Promise.allSettled(
          list.map((p) => portfolios.getPerformance(p.id))
        );
        const nextPerformancesByPortfolioId = list.reduce<Record<string, PortfolioPerformance>>((acc, portfolio, index) => {
          const result = perfResults[index];
          if (result.status === "fulfilled") {
            acc[portfolio.id] = result.value;
          }
          return acc;
        }, {});
        setPerformancesByPortfolioId(nextPerformancesByPortfolioId);
      } else {
        setPerformancesByPortfolioId({});
      }
    } catch (err) {
      console.error("Failed to load dashboard data", err);
      setError(getUserFriendlyError(err, "Failed to load portfolios."));
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchData();
  }, [fetchData, refreshKey]);

  useEffect(() => {
    let cancelled = false;

    async function loadPortfolioChart() {
      if (!isAuthenticated || portfolioList.length === 0) {
        if (!cancelled) {
          setPortfolioChartData([]);
          setChartError(null);
          setIsLoadingChart(false);
        }
        return;
      }

      setIsLoadingChart(true);
      setChartError(null);

      try {
        const portfolioTransactions = await transactions.list();
        const chartSeries = await buildPortfolioPerformanceSeries(
          portfolioTransactions.map((tx) => ({
            symbol: tx.symbol,
            quantity: tx.quantity,
            type: tx.transaction_type,
            date: tx.transaction_date,
          }))
        );

        if (!cancelled) {
          setPortfolioChartData(chartSeries);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load dashboard chart", err);
          setChartError(getUserFriendlyError(err, "Failed to load portfolio chart."));
          setPortfolioChartData([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingChart(false);
        }
      }
    }

    void loadPortfolioChart();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, portfolioList.length, performancesByPortfolioId]);

  const handleTransactionSuccess = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  const handleCreatePortfolio = useCallback(async () => {
    setIsCreatingPortfolio(true);
    setError(null);

    try {
      await portfolios.create(nextPortfolioName);
      setRefreshKey((k) => k + 1);
    } catch (err) {
      console.error("Failed to create portfolio", err);
      setError(getUserFriendlyError(err, "Failed to create portfolio."));
    } finally {
      setIsCreatingPortfolio(false);
    }
  }, [nextPortfolioName]);

  // Aggregate performance across all portfolios
  const performances = Object.values(performancesByPortfolioId);
  const allHoldings: HoldingPerformance[] = performances.flatMap((p) => p.holdings);
  const totalInvested = performances.reduce((sum, p) => sum + p.totals.total_invested, 0);
  const totalCurrentValue = performances.every((p) => p.totals.total_current_value !== null)
    ? performances.reduce((sum, p) => sum + p.totals.total_current_value!, 0)
    : null;
  const cashBalance = currentUser?.cash_balance ?? null;
  const totalAccountValue = cashBalance !== null
    ? cashBalance + (totalCurrentValue ?? totalInvested)
    : null;

  const stats = [
    {
      title: "Total Portfolios",
      value: isLoading ? "—" : String(portfolioList.length),
      icon: <Wallet className="size-5" />,
    },
    {
      title: "Cash Balance",
      value: isLoading ? "—" : fmtUsd(cashBalance),
      icon: <DollarSign className="size-5" />,
    },
    {
      title: "Total Portfolio Value",
      value: isLoading ? "—" : fmtUsd(totalCurrentValue ?? (totalInvested || null)),
      icon: <Trophy className="size-5" />,
    },
    {
      title: "Total Account Value",
      value: isLoading ? "—" : fmtUsd(totalAccountValue),
      icon: <Landmark className="size-5" />,
    },
  ];

  const summaryPortfolios = portfolioList.map((portfolio) => {
    const performance = performancesByPortfolioId[portfolio.id];
    const value = performance
      ? performance.totals.total_current_value ?? performance.totals.total_invested
      : null;
    const invested = performance?.totals.total_invested ?? 0;
    const pnl = performance?.totals.total_unrealized_gain_loss ?? 0;
    const change = invested > 0 ? (pnl / invested) * 100 : 0;

    return {
      id: portfolio.id,
      name: portfolio.name,
      value: fmtUsd(value),
      change,
      assetCount: performance?.holdings.length ?? 0,
    };
  });

  return (
    <div className="space-y-4 sm:space-y-4 lg:space-y-5 2xl:space-y-5">
      <FadeIn>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-2.5">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl 2xl:text-4xl">Dashboard</h1>
            <p className="mt-1.5 text-base leading-5 text-slate-400 md:text-base 2xl:text-[15px] 2xl:leading-6">
              A premium overview of portfolio value, performance, and concentration risk.
            </p>
          </div>
        </div>
      </FadeIn>

      {!isAuthenticated && (
        <FadeIn>
          <GuestBanner />
        </FadeIn>
      )}

      {error && (
        <FadeIn>
          <p className="text-sm text-red-400">{error}</p>
        </FadeIn>
      )}

      <FadeInStagger className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-4 xl:gap-3 2xl:gap-3">
        {stats.map((s) => (
          <div key={s.title} className="h-full w-full">
            <StatsCard {...s} />
          </div>
        ))}
      </FadeInStagger>

      {/* Transaction form + portfolio summary side by side */}
      <div className="grid gap-2.5 sm:gap-3 lg:grid-cols-3 lg:gap-3 2xl:gap-3">
        <div className="h-full w-full lg:col-span-1">
          <TransactionForm
            portfolios={portfolioList}
            onSuccess={handleTransactionSuccess}
            isGuestMode={!isAuthenticated}
          />
        </div>
        <div className="h-full w-full lg:col-span-2">
          {isLoading ? (
            <div className="flex h-full items-center justify-center rounded-[28px] border border-white/10 bg-white/4 px-6 py-10 text-center backdrop-blur-xl">
              <p className="text-sm text-slate-400">Loading portfolios…</p>
            </div>
          ) : (
            <PortfolioSummary
              portfolios={summaryPortfolios}
              onCreate={handleCreatePortfolio}
              isCreating={isCreatingPortfolio}
              isGuestMode={!isAuthenticated}
            />
          )}
        </div>
      </div>

      <div className="grid gap-2.5 sm:gap-3 lg:grid-cols-3 lg:gap-3 2xl:gap-3">
        <div className="h-full w-full lg:col-span-2">
          <PortfolioChart
            data={portfolioChartData}
            isLoading={isLoading || isLoadingChart}
            error={chartError}
            initialRange="1W"
          />
        </div>
        <div className="h-full w-full">
          <AllocationChart />
        </div>
      </div>

      {/* Holdings table */}
      {isLoading ? (
        <FadeIn>
          <div className="flex min-h-[140px] items-center justify-center rounded-[28px] border border-white/10 bg-white/4 px-6 py-6 text-center backdrop-blur-xl md:min-h-[150px]">
            <p className="text-sm text-slate-400">Loading holdings…</p>
          </div>
        </FadeIn>
      ) : (
        <PortfolioHoldings holdings={allHoldings} />
      )}
    </div>
  );
}
