"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { FadeIn } from "@/components/ui/motion";
import { stocks, StockQuote, StockSearchResult } from "@/lib/apiClient";
import StockAutocompleteField from "@/components/market/StockAutocompleteField";
import { useStockSymbolSearch } from "@/components/market/useStockSymbolSearch";

interface StockSearchProps {
  onAddToWatchlist: (quote: StockQuote) => Promise<void> | void;
  watchedSymbols: string[];
}

function fmtUsd(value: number): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function StockSearch({ onAddToWatchlist, watchedSymbols }: StockSearchProps) {
  const [query, setQuery] = useState("");
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);

  const { searchResults, isSearching, searchError } = useStockSymbolSearch(query, selectedSymbol);

  async function loadQuote(symbol: string) {
    setIsFetchingQuote(true);
    setQuoteError(null);
    setAddError(null);
    setQuote(null);

    try {
      const result = await stocks.getQuote(symbol);
      setQuote(result);
    } catch (error) {
      setQuoteError(getErrorMessage(error, `Could not retrieve a quote for ${symbol}.`));
    } finally {
      setIsFetchingQuote(false);
    }
  }

  async function handleSelectResult(result: StockSearchResult) {
    setSelectedSymbol(result.symbol);
    setQuery(result.symbol);
    await loadQuote(result.symbol);
  }

  async function handleAdd() {
    if (!quote) return;

    setIsAdding(true);
    setAddError(null);

    try {
      await Promise.resolve(onAddToWatchlist(quote));
    } catch (error) {
      setAddError(getErrorMessage(error, `Could not add ${quote.symbol} to the watchlist.`));
    } finally {
      setIsAdding(false);
    }
  }

  const changePositive = quote?.change !== null && quote?.change !== undefined && quote.change >= 0;
  const isLoading = isSearching || isFetchingQuote;
  const isSelectedInWatchlist = !!quote && watchedSymbols.includes(quote.symbol);

  return (
    <Card className="glass-panel-strong overflow-visible" glow>
      <CardHeader className="border-b border-white/10 pb-3">
        <CardTitle>Stock Search</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4 overflow-visible pt-4">
        <div className="space-y-3 overflow-visible">
          <StockAutocompleteField
            searchQuery={query}
            searchResults={searchResults}
            selectedSymbol={selectedSymbol}
            isSearching={isSearching}
            searchError={searchError}
            placeholder="Search by company or symbol"
            ariaLabel="Search stocks"
            leadingIcon={<Search className="size-4" />}
            onSearchQueryChange={(value) => {
              setSelectedSymbol(null);
              setQuery(value);
              setQuote(null);
              setQuoteError(null);
              setAddError(null);
            }}
            onSelectResult={handleSelectResult}
          />
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
            Pick a result to load the latest quote and add it to your watchlist.
          </p>
        </div>

        {isLoading && (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span aria-hidden="true" className="animate-pulse">●</span>
            <span aria-hidden="true" className="animate-pulse delay-75">●</span>
            <span aria-hidden="true" className="animate-pulse delay-150">●</span>
            <span className="ml-1">{isFetchingQuote ? "Fetching quote…" : "Searching matches…"}</span>
          </div>
        )}

        {quoteError && (
          <FadeIn>
            <p className="rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              {quoteError}
            </p>
          </FadeIn>
        )}

        {addError && (
          <FadeIn>
            <p className="rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              {addError}
            </p>
          </FadeIn>
        )}

        {quote && !isFetchingQuote && (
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
                  onClick={() => void handleAdd()}
                  disabled={isAdding || isSelectedInWatchlist}
                >
                  {isSelectedInWatchlist ? "In Watchlist" : isAdding ? "Adding…" : "+ Add to Watchlist"}
                </Button>
              </div>
            </div>
          </FadeIn>
        )}
      </CardContent>
    </Card>
  );
}
