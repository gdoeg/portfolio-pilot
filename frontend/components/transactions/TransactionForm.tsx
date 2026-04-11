"use client";

import { useState } from "react";
import { transactions, TransactionCreate, Portfolio } from "@/lib/apiClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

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
}

export default function TransactionForm({ portfolios, onSuccess }: TransactionFormProps) {
  const [portfolioId, setPortfolioId] = useState("");
  const [symbol, setSymbol] = useState("");
  const [shares, setShares] = useState("");
  const [price, setPrice] = useState("");
  const [txType, setTxType] = useState<"buy" | "sell">("buy");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const effectivePortfolioId = portfolioId || (portfolios[0]?.id ?? "");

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
      shares: parseFloat(shares),
      price_per_share: parseFloat(price),
      transaction_date: new Date().toISOString().split("T")[0],
    };

    try {
      await transactions.create(payload);
      setSuccess(true);
      setSymbol("");
      setShares("");
      setPrice("");
      setTxType("buy");
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transaction failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card glow className="h-full w-full">
      <CardHeader className="px-4 pt-4 md:px-6 md:pt-6 2xl:px-8 2xl:pt-8">
        <CardTitle className="text-lg md:text-xl 2xl:text-2xl">New Transaction</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 md:px-6 md:pb-6 2xl:px-8 2xl:pb-8">
        <form onSubmit={handleSubmit} className="space-y-3">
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

          <div className="grid grid-cols-2 gap-3">
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as "buy" | "sell")}
              className={selectClass}
              disabled={isLoading}
            >
              <option value="buy" className="bg-slate-900">BUY</option>
              <option value="sell" className="bg-slate-900">SELL</option>
            </select>

            <Input
              type="text"
              placeholder="Symbol (e.g. AAPL)"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              required
              disabled={isLoading}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              placeholder="Shares"
              value={shares}
              onChange={(e) => setShares(e.target.value)}
              min="0.0001"
              step="any"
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
      </CardContent>
    </Card>
  );
}
