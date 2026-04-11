"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { FadeIn } from "@/components/ui/motion";
import { stocks, StockQuote } from "@/lib/apiClient";

interface StockSearchProps {
  onAddToWatchlist: (quote: StockQuote) => void;
}

function fmtUsd(value: number): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function StockSearch({ onAddToWatchlist }: StockSearchProps) {
  const [symbol, setSymbol] = useState("");
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = symbol.trim().toUpperCase();
    if (!trimmed) return;

    setIsLoading(true);
    setError(null);
    setQuote(null);

    try {
      const result = await stocks.getQuote(trimmed);
      setQuote(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not find data for symbol "${trimmed}".`
      );
    } finally {
      setIsLoading(false);
    }
  }

  const changePositive = quote?.change !== null && quote?.change !== undefined && quote.change >= 0;

  return (
    <Card className="glass-panel-strong" glow>
      <CardHeader className="border-b border-white/10 pb-3">
        <CardTitle>Stock Search</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <form onSubmit={handleSearch} className="flex gap-2">
          <Input
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            placeholder="Enter symbol (e.g. AAPL)"
            className="flex-1 uppercase"
            disabled={isLoading}
            aria-label="Stock symbol"
          />
          <Button type="submit" disabled={isLoading || !symbol.trim()} size="default">
            <Search className="mr-1.5 size-4" />
            {isLoading ? "Searching…" : "Search"}
          </Button>
        </form>

        {isLoading && (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span aria-hidden="true" className="animate-pulse">●</span>
            <span aria-hidden="true" className="animate-pulse delay-75">●</span>
            <span aria-hidden="true" className="animate-pulse delay-150">●</span>
            <span className="ml-1">Fetching data…</span>
          </div>
        )}

        {error && (
          <FadeIn>
            <p className="rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              {error}
            </p>
          </FadeIn>
        )}

        {quote && !isLoading && (
          <FadeIn>
            <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Symbol</p>
                  <p className="mt-1 text-2xl font-semibold text-white">{quote.symbol}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Current Price</p>
                  <p className="mt-1 text-2xl font-semibold text-white">{fmtUsd(quote.price)}</p>
                  {quote.change !== null && quote.change !== undefined && (
                    <p className={`mt-1 text-sm font-medium ${changePositive ? "text-emerald-400" : "text-red-400"}`}>
                      {changePositive ? "▲" : "▼"} {fmtUsd(Math.abs(quote.change))}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-4">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onAddToWatchlist(quote)}
                >
                  + Add to Watchlist
                </Button>
              </div>
            </div>
          </FadeIn>
        )}
      </CardContent>
    </Card>
  );
}
