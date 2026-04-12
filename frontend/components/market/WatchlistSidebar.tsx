"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FadeIn } from "@/components/ui/motion";
import { stocks } from "@/lib/apiClient";

interface WatchlistEntry {
  symbol: string;
  price: number | null;
  change: number | null;
}

interface WatchlistSidebarProps {
  watchlist: string[];
  onRemove: (symbol: string) => Promise<void> | void;
  onSelectSymbol?: (symbol: string) => void;
  activeSymbol?: string | null;
  isLoading?: boolean;
  error?: string | null;
}

function fmtUsd(value: number | null): string {
  if (value === null) return "—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function WatchlistSidebar({
  watchlist,
  onRemove,
  onSelectSymbol,
  activeSymbol = null,
  isLoading = false,
  error = null,
}: WatchlistSidebarProps) {
  const [entries, setEntries] = useState<WatchlistEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (watchlist.length === 0) {
      return;
    }

    let isCancelled = false;
    async function loadEntries() {
      setLoading(true);
      setQuoteError(null);

      const results = await Promise.allSettled(watchlist.map((sym) => stocks.getQuote(sym)));
      if (isCancelled) {
        return;
      }

      const updated: WatchlistEntry[] = watchlist.map((sym, i) => {
        const result = results[i];
        if (result.status === "fulfilled") {
          return {
            symbol: result.value.symbol,
            price: result.value.price,
            change: result.value.change,
          };
        }
        return { symbol: sym, price: null, change: null };
      });

      if (results.some((result) => result.status === "rejected")) {
        setQuoteError("Some watchlist prices could not be refreshed.");
      }

      setEntries(updated);
      setLoading(false);
    }

    void loadEntries();

    return () => {
      isCancelled = true;
    };
  }, [watchlist, isLoading]);

  return (
    <Card className="glass-panel-strong h-full">
      <CardHeader className="border-b border-white/10 pb-3">
        <CardTitle>Watchlist</CardTitle>
      </CardHeader>

      <CardContent className="pt-4">
        {error ? (
          <p className="rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        ) : isLoading || loading ? (
          <div role="status" aria-label="Loading watchlist data" className="flex items-center gap-2 text-sm text-slate-400">
            <span aria-hidden="true" className="animate-pulse">●</span>
            <span aria-hidden="true" className="animate-pulse delay-75">●</span>
            <span aria-hidden="true" className="animate-pulse delay-150">●</span>
          </div>
        ) : watchlist.length === 0 ? (
          <p className="text-sm text-slate-500">
            No stocks saved yet. Search for a stock and add it to build your watchlist.
          </p>
        ) : (
          <FadeIn>
            <div className="space-y-3">
              {quoteError && (
                <p className="rounded-2xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-200">
                  {quoteError}
                </p>
              )}
              <ul className="space-y-2">
              {entries.map((entry) => {
                const changePositive = entry.change !== null && entry.change >= 0;
                const isActive = activeSymbol === entry.symbol;
                return (
                  <li
                    key={entry.symbol}
                    className={`flex items-center gap-3 rounded-2xl border px-2 py-2 transition ${
                      isActive
                        ? "border-sky-300/50 bg-sky-400/10"
                        : "border-white/10 bg-white/4"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSymbol?.(entry.symbol)}
                      className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl px-2 py-1 text-left outline-none transition hover:bg-white/6 focus-visible:ring-2 focus-visible:ring-sky-300/60"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">{entry.symbol}</p>
                        {entry.change !== null && (
                          <p className={`text-xs font-medium ${changePositive ? "text-emerald-400" : "text-red-400"}`}>
                            {changePositive ? "▲" : "▼"} {fmtUsd(Math.abs(entry.change ?? 0))}
                          </p>
                        )}
                      </div>
                      <span className="text-sm font-medium text-white">{fmtUsd(entry.price)}</span>
                    </button>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${entry.symbol}`}
                        onClick={() => void onRemove(entry.symbol)}
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
              </ul>
            </div>
          </FadeIn>
        )}
      </CardContent>
    </Card>
  );
}
