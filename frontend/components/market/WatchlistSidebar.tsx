"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FadeIn } from "@/components/ui/motion";
import { stocks, StockQuote } from "@/lib/apiClient";

interface WatchlistEntry {
  symbol: string;
  price: number | null;
  change: number | null;
}

interface WatchlistSidebarProps {
  watchlist: string[];
  onRemove: (symbol: string) => void;
}

function fmtUsd(value: number | null): string {
  if (value === null) return "—";
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function WatchlistSidebar({ watchlist, onRemove }: WatchlistSidebarProps) {
  const [entries, setEntries] = useState<WatchlistEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (watchlist.length === 0) {
      setEntries([]);
      return;
    }

    setLoading(true);
    Promise.allSettled(watchlist.map((sym) => stocks.getQuote(sym))).then((results) => {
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
      setEntries(updated);
      setLoading(false);
    });
  }, [watchlist]);

  return (
    <Card className="glass-panel-strong h-full">
      <CardHeader className="border-b border-white/10 pb-3">
        <CardTitle>Watchlist</CardTitle>
      </CardHeader>

      <CardContent className="pt-4">
        {watchlist.length === 0 ? (
          <p className="text-sm text-slate-500">
            No stocks added yet. Search for a symbol and click &ldquo;Add to Watchlist&rdquo;.
          </p>
        ) : loading ? (
          <div role="status" aria-label="Loading watchlist data" className="flex items-center gap-2 text-sm text-slate-400">
            <span aria-hidden="true" className="animate-pulse">●</span>
            <span aria-hidden="true" className="animate-pulse delay-75">●</span>
            <span aria-hidden="true" className="animate-pulse delay-150">●</span>
          </div>
        ) : (
          <FadeIn>
            <ul className="space-y-2">
              {entries.map((entry) => {
                const changePositive = entry.change !== null && entry.change >= 0;
                return (
                  <li
                    key={entry.symbol}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/4 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{entry.symbol}</p>
                      {entry.change !== null && (
                        <p className={`text-xs font-medium ${changePositive ? "text-emerald-400" : "text-red-400"}`}>
                          {changePositive ? "▲" : "▼"} {fmtUsd(Math.abs(entry.change ?? 0))}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-medium text-white">{fmtUsd(entry.price)}</span>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${entry.symbol}`}
                        onClick={() => onRemove(entry.symbol)}
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </FadeIn>
        )}
      </CardContent>
    </Card>
  );
}
