"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PortfolioSummary from "@/components/dashboard/PortfolioSummary";
import PortfolioCard from "@/components/portfolio/PortfolioCard";
import { FadeIn, FadeInStagger } from "@/components/ui/motion";
import { portfolios, Portfolio, ApiError } from "@/lib/apiClient";
import { useAuth } from "@/context/AuthContext";
import GuestBanner from "@/components/layout/GuestBanner";
import { getUserFriendlyError } from "@/lib/errors";

export default function PortfolioPage() {
  const { token, user } = useAuth();
  const isAuthenticated = Boolean(token || user);

  const [portfolioList, setPortfolioList] = useState<Portfolio[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingPortfolio, setIsCreatingPortfolio] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPortfolios = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    if (!isAuthenticated) {
      setPortfolioList([]);
      setIsLoading(false);
      return;
    }

    try {
      const list = await portfolios.list();
      setPortfolioList(list);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setPortfolioList([]);
      } else {
        console.error("Failed to load portfolios", err);
        setError(getUserFriendlyError(err, "Failed to load portfolios."));
      }
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchPortfolios();
  }, [fetchPortfolios]);

  const nextPortfolioName = portfolioList.length === 0
    ? "My Portfolio"
    : `Portfolio ${portfolioList.length + 1}`;

  const handleCreatePortfolio = useCallback(async () => {
    setIsCreatingPortfolio(true);
    setError(null);

    try {
      await portfolios.create(nextPortfolioName);
      await fetchPortfolios();
    } catch (err) {
      console.error("Failed to create portfolio", err);
      setError(getUserFriendlyError(err, "Failed to create portfolio."));
    } finally {
      setIsCreatingPortfolio(false);
    }
  }, [fetchPortfolios, nextPortfolioName]);

  const hasPortfolios = portfolioList.length > 0;

  return (
    <div className="space-y-5 sm:space-y-6 2xl:space-y-8">
      <FadeIn>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl 2xl:text-4xl">Portfolio</h1>
            <p className="mt-2 text-base leading-5 text-slate-400 md:text-base 2xl:text-[15px] 2xl:leading-6">
              Review all portfolios, compare performance, and jump into each allocation in one place.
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

      {isLoading ? (
        <FadeIn>
          <div className="rounded-[28px] border border-white/10 bg-white/4 px-6 py-10 text-center backdrop-blur-xl">
            <p className="text-sm text-slate-400">Loading portfolios…</p>
          </div>
        </FadeIn>
      ) : !isAuthenticated ? (
        <FadeIn>
          <div className="rounded-[28px] border border-white/10 bg-white/4 px-6 py-10 text-center backdrop-blur-xl">
            <h2 className="text-lg font-semibold text-white">Sign in to view your portfolio</h2>
            <p className="mt-2 text-sm text-slate-400">
              Create an account to start tracking holdings, performance, and allocation.
            </p>
            <div className="mt-4 flex justify-center">
              <Link
                href="/login"
                className="rounded-full border border-white/20 bg-white/8 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/12"
              >
                Sign In
              </Link>
            </div>
          </div>
        </FadeIn>
      ) : hasPortfolios ? (
        <>
          <FadeInStagger className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:gap-5">
            {portfolioList.map((portfolio) => (
              <div key={portfolio.id} className="h-full w-full">
                <PortfolioCard
                  id={portfolio.id}
                  name={portfolio.name}
                  totalValue="$—"
                  change={0}
                  assetCount={0}
                />
              </div>
            ))}
          </FadeInStagger>

          <PortfolioSummary
            portfolios={portfolioList.map(({ id, name }) => ({
              id,
              name,
              value: "$—",
              change: 0,
              assetCount: 0,
            }))}
            onCreate={handleCreatePortfolio}
            isCreating={isCreatingPortfolio}
          />
        </>
      ) : (
        <FadeIn>
          <div className="rounded-[28px] border border-white/10 bg-white/4 px-6 py-10 text-center backdrop-blur-xl">
            <h2 className="text-lg font-semibold text-white">No portfolios yet</h2>
            <p className="mt-2 text-sm text-slate-400">
              Create your first portfolio to start tracking holdings, performance, and allocation.
            </p>
            <div className="mt-4 flex justify-center">
              <PortfolioSummary
                portfolios={[]}
                onCreate={handleCreatePortfolio}
                isCreating={isCreatingPortfolio}
              />
            </div>
          </div>
        </FadeIn>
      )}
    </div>
  );
}
