"use client";

import { useCallback, useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";

import StockSearch from "@/components/market/StockSearch";
import WatchlistSidebar from "@/components/market/WatchlistSidebar";
import { FadeIn } from "@/components/ui/motion";
import { ApiError, StockQuote, watchlist as watchlistApi } from "@/lib/apiClient";
import { useAuth } from "@/context/AuthContext";
import GuestBanner from "@/components/layout/GuestBanner";
import { getUserFriendlyError } from "@/lib/errors";

export default function MarketPage() {
  const { token, user } = useAuth();
  const isAuthenticated = Boolean(token || user);

  const [watchlist, setWatchlist] = useState<string[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [isWatchlistLoading, setIsWatchlistLoading] = useState(true);
  const [watchlistError, setWatchlistError] = useState<string | null>(null);

  const loadWatchlist = useCallback(async () => {
    setIsWatchlistLoading(true);
    setWatchlistError(null);

    if (!isAuthenticated) {
      setWatchlist([]);
      setIsWatchlistLoading(false);
      return;
    }

    try {
      const items = await watchlistApi.list();
      setWatchlist(items.map((item) => item.symbol));
    } catch (error) {
      setWatchlist([]);
      if (!(error instanceof ApiError && error.status === 401)) {
        console.error("Failed to load watchlist", error);
        setWatchlistError(getUserFriendlyError(error, "Could not load watchlist."));
      }
    } finally {
      setIsWatchlistLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadWatchlist();
  }, [loadWatchlist]);

  const handleAddToWatchlist = useCallback(async (quote: StockQuote) => {
    setWatchlistError(null);
    try {
      const item = await watchlistApi.add({ symbol: quote.symbol });
      setWatchlist((prev) => (prev.includes(item.symbol) ? prev : [item.symbol, ...prev]));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return;
      }
      console.error("Failed to add stock to watchlist", error);
      setWatchlistError(getUserFriendlyError(error, `Could not add ${quote.symbol} to the watchlist.`));
    }
  }, []);

  const handleRemoveFromWatchlist = useCallback(async (symbol: string) => {
    setWatchlistError(null);
    try {
      await watchlistApi.remove(symbol);
      setWatchlist((prev) => prev.filter((entry) => entry !== symbol));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return;
      }
      console.error("Failed to remove stock from watchlist", error);
      setWatchlistError(getUserFriendlyError(error, `Could not remove ${symbol} from the watchlist.`));
    }
  }, []);

  return (
    <div className="space-y-5 sm:space-y-6 2xl:space-y-8">
      <FadeIn>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
          <div className="max-w-3xl">
            <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-sky-100 backdrop-blur-xl">
              <TrendingUp className="size-3.5 text-violet-300" />
              Live market data
            </div>
            <h1 className="text-2xl font-semibold text-white sm:text-2xl lg:text-3xl 2xl:text-4xl">
              Market
            </h1>
            <p className="mt-2 text-base leading-5 text-slate-400 md:text-base 2xl:text-[15px] 2xl:leading-6">
              Search stocks, view live prices, and track your watchlist.
            </p>
          </div>
        </div>
      </FadeIn>

      {!isAuthenticated && (
        <FadeIn>
          <GuestBanner message="Sign in to save stocks to your watchlist and unlock full features." />
        </FadeIn>
      )}

      <div className="grid gap-4 lg:grid-cols-3 lg:gap-5 2xl:gap-6">
        {/* Main content: search + result */}
        <div className="lg:col-span-2">
          <StockSearch
            onAddToWatchlist={handleAddToWatchlist}
            watchedSymbols={watchlist}
            selectedSymbol={selectedSymbol}
            onSelectedSymbolChange={setSelectedSymbol}
          />
        </div>

        {/* Watchlist sidebar */}
        <div className="lg:col-span-1">
          <WatchlistSidebar
            watchlist={watchlist}
            onRemove={handleRemoveFromWatchlist}
            onSelectSymbol={setSelectedSymbol}
            activeSymbol={selectedSymbol}
            isLoading={isWatchlistLoading}
            error={watchlistError}
          />
        </div>
      </div>
    </div>
  );
}
