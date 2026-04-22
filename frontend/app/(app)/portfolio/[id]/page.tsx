"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import HoldingRow from "@/components/portfolio/HoldingRow";
import PortfolioChart from "@/components/charts/PortfolioChart";
import AllocationChart from "@/components/charts/AllocationChart";
import Badge from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { FadeIn } from "@/components/ui/motion";
import { portfolios, Portfolio, PortfolioPerformance, transactions } from "@/lib/apiClient";
import { buildPortfolioPerformanceSeries, PortfolioValuePoint } from "@/lib/portfolioPerformance";
import { getUserFriendlyError } from "@/lib/errors";

const ALLOCATION_COLORS = [
  "#10b981",
  "#3b82f6",
  "#f59e0b",
  "#6b7280",
  "#8b5cf6",
  "#ef4444",
  "#ec4899",
  "#14b8a6",
];

function formatCurrency(value: number | null | undefined): string {
  if (value == null) return "$—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function PortfolioDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [performance, setPerformance] = useState<PortfolioPerformance | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartData, setChartData] = useState<PortfolioValuePoint[]>([]);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [chartError, setChartError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const [portfolioList, perf] = await Promise.all([
        portfolios.list(),
        portfolios.getPerformance(id),
      ]);
      setPortfolio(portfolioList.find((p) => p.id === id) ?? null);
      setPerformance(perf);
    } catch (err) {
      console.error("Failed to load portfolio details", err);
      setError(getUserFriendlyError(err, "Failed to load portfolio."));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    let cancelled = false;

    async function loadChart() {
      if (!id) {
        if (!cancelled) {
          setChartData([]);
          setChartError(null);
          setIsLoadingChart(false);
        }
        return;
      }

      setIsLoadingChart(true);
      setChartError(null);

      try {
        const portfolioTransactions = await transactions.list(id);
        const series = await buildPortfolioPerformanceSeries(
          portfolioTransactions.map((tx) => ({
            symbol: tx.symbol,
            quantity: tx.quantity,
            type: tx.transaction_type,
            date: tx.transaction_date,
          }))
        );
        if (!cancelled) {
          setChartData(series);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load portfolio chart", err);
          setChartError(getUserFriendlyError(err, "Failed to load portfolio chart."));
          setChartData([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingChart(false);
        }
      }
    }

    void loadChart();

    return () => {
      cancelled = true;
    };
  }, [id, performance]);

  const totalValue = useMemo(
    () => performance?.totals.total_current_value ?? performance?.totals.total_invested ?? null,
    [performance],
  );

  const totalGain = performance?.totals.total_unrealized_gain_loss ?? null;
  const holdingsCount = performance?.holdings.length ?? 0;

  const gainPct = useMemo(() => {
    const invested = performance?.totals.total_invested;
    if (!invested || invested === 0 || totalGain == null) return null;
    return (totalGain / invested) * 100;
  }, [performance, totalGain]);

  const allocationData = useMemo(() => {
    if (!performance?.holdings.length || !totalValue) return [];
    return performance.holdings
      .filter((h) => h.current_value != null && h.current_value > 0)
      .map((h, i) => ({
        label: h.symbol,
        percentage: parseFloat(((h.current_value! / totalValue) * 100).toFixed(1)),
        color: ALLOCATION_COLORS[i % ALLOCATION_COLORS.length],
      }));
  }, [performance, totalValue]);

  const holdingRows = useMemo(() => {
    if (!performance?.holdings.length) return [];
    const tv = totalValue ?? 0;
    return performance.holdings.map((h) => {
      const value = h.current_value ?? 0;
      const changePct =
        h.total_invested > 0 && h.unrealized_gain_loss != null
          ? (h.unrealized_gain_loss / h.total_invested) * 100
          : 0;
      const allocation = tv > 0 ? (value / tv) * 100 : 0;
      return {
        symbol: h.symbol,
        name: "",
        quantity: h.shares,
        price: formatCurrency(h.current_price),
        value: formatCurrency(value),
        change: parseFloat(changePct.toFixed(2)),
        allocation: parseFloat(allocation.toFixed(1)),
      };
    });
  }, [performance, totalValue]);

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-slate-400">Loading portfolio…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm text-red-400">{error}</p>
      </div>
    );
  }

  const portfolioName = portfolio?.name ?? "Portfolio";
  const totalGainFormatted =
    totalGain == null
      ? "$—"
      : `${totalGain >= 0 ? "+" : ""}${formatCurrency(totalGain)}`;

  return (
    <div className="space-y-5 sm:space-y-6">
      <FadeIn>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl">
                {portfolioName}
              </h1>
              {gainPct != null && (
                <Badge variant={gainPct >= 0 ? "success" : "danger"}>
                  {gainPct >= 0 ? "▲" : "▼"} {Math.abs(gainPct).toFixed(1)}%
                </Badge>
              )}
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
          { label: "Total Value", value: formatCurrency(totalValue) },
          { label: "Total Gain", value: totalGainFormatted },
          { label: "Holdings", value: String(holdingsCount) },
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
          <PortfolioChart
            title="Portfolio Performance"
            data={chartData}
            isLoading={isLoadingChart}
            error={chartError}
            initialRange="1W"
          />
        </div>
        <AllocationChart data={allocationData} />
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
                {holdingRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                      No holdings yet
                    </td>
                  </tr>
                ) : (
                  holdingRows.map((h) => <HoldingRow key={h.symbol} {...h} />)
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
