"use client";

import { useState } from "react";
import { TrendingUp } from "lucide-react";

import StockSearch from "@/components/market/StockSearch";
import WatchlistSidebar from "@/components/market/WatchlistSidebar";
import { FadeIn } from "@/components/ui/motion";
import { StockQuote } from "@/lib/apiClient";

export default function MarketPage() {
  const [watchlist, setWatchlist] = useState<string[]>([]);

  function handleAddToWatchlist(quote: StockQuote) {
    setWatchlist((prev) =>
      prev.includes(quote.symbol) ? prev : [...prev, quote.symbol]
    );
  }

  function handleRemoveFromWatchlist(symbol: string) {
    setWatchlist((prev) => prev.filter((s) => s !== symbol));
  }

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

      <div className="grid gap-4 lg:grid-cols-3 lg:gap-5 2xl:gap-6">
        {/* Main content: search + result */}
        <div className="lg:col-span-2">
          <StockSearch onAddToWatchlist={handleAddToWatchlist} />
        </div>

        {/* Watchlist sidebar */}
        <div className="lg:col-span-1">
          <WatchlistSidebar watchlist={watchlist} onRemove={handleRemoveFromWatchlist} />
        </div>
      </div>
    </div>
  );
}
