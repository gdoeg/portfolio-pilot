"use client";

import { useState } from "react";
import { stocks, transactions, TransactionCreate, Portfolio, StockSearchResult } from "@/lib/apiClient";
import StockAutocompleteField from "@/components/market/StockAutocompleteField";
import { useStockSymbolSearch } from "@/components/market/useStockSymbolSearch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { getUserFriendlyError } from "@/lib/errors";

const selectClass = cn(
  "flex h-9 w-full min-w-0 rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-1.5",
  "text-sm text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl",
  "transition-[border-color,box-shadow,background-color] outline-none",
  "focus-visible:border-sky-300/45 focus-visible:ring-4 focus-visible:ring-sky-400/15",
  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-white/6 disabled:opacity-50"
);

interface TransactionFormProps {
  portfolios: Portfolio[];
  onSuccess: () => void;
  isGuestMode?: boolean;
}

export default function TransactionForm({ portfolios, onSuccess, isGuestMode = false }: TransactionFormProps) {
  const [portfolioId, setPortfolioId] = useState("");
  const [symbol, setSymbol] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [selectedPrice, setSelectedPrice] = useState<number | null>(null);
  const [shares, setShares] = useState("");
  const [price, setPrice] = useState("");
  const [txType, setTxType] = useState<"buy" | "sell">("buy");
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingQuote, setIsFetchingQuote] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const { searchResults, isSearching, searchError } = useStockSymbolSearch(searchQuery, selectedSymbol);

  const effectivePortfolioId = portfolioId || (portfolios[0]?.id ?? "");

  function handleSymbolChange(value: string) {
    setSearchQuery(value);
    setSymbol(value);
    setQuoteError(null);

    if (selectedSymbol && value.trim().toUpperCase() !== selectedSymbol) {
      setSelectedSymbol(null);
      setSelectedPrice(null);
      setPrice("");
    }
  }

  async function handleSelectResult(result: StockSearchResult) {
    setSelectedSymbol(result.symbol);
    setSearchQuery(result.symbol);
    setSymbol(result.symbol);
    setQuoteError(null);
    setIsFetchingQuote(true);

    try {
      const quote = await stocks.getQuote(result.symbol);
      setSelectedPrice(quote.price);
      setPrice(String(quote.price));
    } catch (err) {
      setSelectedPrice(null);
      setPrice("");
      console.error("Failed to retrieve transaction quote", err);
      setQuoteError(getUserFriendlyError(err, `Could not retrieve a quote for ${result.symbol}.`));
    } finally {
      setIsFetchingQuote(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!effectivePortfolioId) {
      setError("No portfolio available. Create one first.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccess(false);

    const payload: TransactionCreate = {
      portfolio_id: effectivePortfolioId,
      symbol: symbol.toUpperCase().trim(),
      transaction_type: txType,
      quantity: Number(shares),
      price_per_share: price ? parseFloat(price) : undefined,
      transaction_date: new Date().toISOString(),
    };

    try {
      await transactions.create(payload);
      setSuccess(true);
      setSymbol("");
      setSearchQuery("");
      setSelectedSymbol(null);
      setSelectedPrice(null);
      setShares("");
      setPrice("");
      setTxType("buy");
      setQuoteError(null);
      onSuccess();
    } catch (err) {
      console.error("Transaction submission failed", err);
      setError(getUserFriendlyError(err, "Transaction failed."));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card glow className="h-full w-full overflow-visible">
      <CardHeader className="px-4 pt-4 md:px-5 md:pt-5 2xl:px-6 2xl:pt-6">
        <CardTitle className="text-lg md:text-xl 2xl:text-2xl">New Transaction</CardTitle>
      </CardHeader>
      <CardContent className="overflow-visible px-4 pb-4 md:px-5 md:pb-5 2xl:px-6 2xl:pb-6">
        {isGuestMode ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-5 text-center">
            <p className="text-sm text-slate-400">
              Trading is disabled in Guest Mode.
            </p>
            <p className="text-xs text-slate-500">
              <a href="/login" className="text-sky-400 underline-offset-2 hover:underline">Sign in</a> to buy and sell stocks.
            </p>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          {portfolios.length > 1 && (
            <select
              value={effectivePortfolioId}
              onChange={(e) => setPortfolioId(e.target.value)}
              className={selectClass}
              disabled={isLoading}
            >
              {portfolios.map((p) => (
                <option key={p.id} value={p.id} className="bg-slate-900">
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <div className="grid min-w-0 grid-cols-[120px_minmax(0,1fr)] gap-2.5">
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as "buy" | "sell")}
              className={selectClass}
              disabled={isLoading}
            >
              <option value="buy" className="bg-slate-900">BUY</option>
              <option value="sell" className="bg-slate-900">SELL</option>
            </select>

            <StockAutocompleteField
              searchQuery={searchQuery}
              searchResults={searchResults}
              selectedSymbol={selectedSymbol}
              isSearching={isSearching}
              searchError={searchError}
              placeholder="Symbol (e.g. AAPL)"
              ariaLabel="Stock symbol"
              disabled={isLoading}
              required
              inputClassName="w-full"
              onSearchQueryChange={handleSymbolChange}
              onSelectResult={handleSelectResult}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Input
              type="number"
              placeholder="Shares"
              value={shares}
              onChange={(e) => setShares(e.target.value)}
              min="1"
              step="1"
              required
              disabled={isLoading}
            />
            <Input
              type="number"
              placeholder="Price per share"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              min="0.0001"
              step="any"
              required
              disabled={isLoading}
            />
          </div>

          {(quoteError || isFetchingQuote || selectedPrice !== null) && (
            <p className="text-xs text-slate-400">
              {isFetchingQuote
                ? "Fetching latest quote…"
                : quoteError
                  ? quoteError
                  : `Latest quote loaded at $${selectedPrice?.toFixed(2)} per share.`}
            </p>
          )}

          {error && (
            <p className="text-xs text-red-400">{error}</p>
          )}
          {success && (
            <p className="text-xs text-emerald-400">Transaction submitted successfully.</p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="sm"
            className="w-full"
            disabled={isLoading || portfolios.length === 0}
          >
            {isLoading ? "Submitting…" : "Submit Trade"}
          </Button>
        </form>
        )}
      </CardContent>
    </Card>
  );
}
