"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BellRing, Trash2 } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import { FadeIn } from "@/components/ui/motion";
import { alerts as alertsApi, ApiError, PriceAlert } from "@/lib/apiClient";
import { getUserFriendlyError } from "@/lib/errors";

interface AlertsPanelProps {
  isGuestMode?: boolean;
}

function fmtUsd(value: number): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function AlertsPanel({ isGuestMode = false }: AlertsPanelProps) {
  const [alertList, setAlertList] = useState<PriceAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Form state
  const [symbol, setSymbol] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [direction, setDirection] = useState<"above" | "below">("above");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAlerts = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    if (isGuestMode) {
      setAlertList([]);
      setIsLoading(false);
      return;
    }

    try {
      const data = await alertsApi.list();
      setAlertList(data);
    } catch (error) {
      setAlertList([]);
      if (!(error instanceof ApiError && error.status === 401)) {
        console.error("Failed to load alerts", error);
        setLoadError(getUserFriendlyError(error, "Could not load alerts."));
      }
    } finally {
      setIsLoading(false);
    }
  }, [isGuestMode]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const handleCreate = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setFormError(null);

      if (isGuestMode) {
        setFormError("Sign in to create alerts.");
        return;
      }

      const sym = symbol.trim().toUpperCase();
      const price = parseFloat(targetPrice);

      if (!sym) {
        setFormError("Symbol is required.");
        return;
      }
      if (isNaN(price) || price <= 0) {
        setFormError("Enter a valid target price greater than 0.");
        return;
      }

      setIsSubmitting(true);
      try {
        const created = await alertsApi.create({ symbol: sym, target_price: price, direction });
        setAlertList((prev) => [created, ...prev]);
        setSymbol("");
        setTargetPrice("");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          setFormError("Sign in to create alerts.");
          return;
        }
        console.error("Failed to create alert", error);
        setFormError(getUserFriendlyError(error, "Could not create alert."));
      } finally {
        setIsSubmitting(false);
      }
    },
    [direction, isGuestMode, symbol, targetPrice],
  );

  const handleDelete = useCallback(async (id: string) => {
    if (isGuestMode) {
      return;
    }

    try {
      await alertsApi.delete(id);
      setAlertList((prev) => prev.filter((a) => a.id !== id));
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return;
      }
      console.error("Failed to delete alert", error);
      setLoadError(getUserFriendlyError(error, "Could not delete alert."));
    }
  }, [isGuestMode]);

  return (
    <div className="space-y-5">
      {/* Create alert form */}
      <Card className="glass-panel-strong">
        <CardHeader className="border-b border-white/10 pb-3">
          <CardTitle>Set a Price Alert</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-xs uppercase tracking-widest text-slate-400">Symbol</label>
                <Input
                  placeholder="e.g. AAPL"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value)}
                  className="uppercase"
                  disabled={isGuestMode || isSubmitting}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs uppercase tracking-widest text-slate-400">Target price ($)</label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="e.g. 200.00"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  disabled={isGuestMode || isSubmitting}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs uppercase tracking-widest text-slate-400">Direction</label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as "above" | "below")}
                  disabled={isGuestMode || isSubmitting}
                  className="h-10 w-full rounded-2xl border border-white/10 bg-white/6 px-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                >
                  <option value="above">Rises above</option>
                  <option value="below">Falls below</option>
                </select>
              </div>
            </div>

            {formError && (
              <p className="rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-2 text-sm text-red-300">
                {formError}
              </p>
            )}

            <Button type="submit" disabled={isGuestMode || isSubmitting} className="w-full sm:w-auto">
              {isGuestMode ? "Sign In to Create Alerts" : isSubmitting ? "Creating…" : "Create Alert"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Alert list */}
      <Card className="glass-panel-strong">
        <CardHeader className="border-b border-white/10 pb-3">
          <CardTitle>Your Alerts</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {loadError && (
            <p className="rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              {loadError}
            </p>
          )}
          {isLoading ? (
            <div role="status" aria-label="Loading alerts" className="flex items-center gap-2 text-sm text-slate-400">
              <span aria-hidden="true" className="animate-pulse">●</span>
              <span aria-hidden="true" className="animate-pulse delay-75">●</span>
              <span aria-hidden="true" className="animate-pulse delay-150">●</span>
            </div>
          ) : isGuestMode ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <Bell className="size-8 text-slate-600" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-white">Sign in to manage alerts</p>
                <p className="text-sm text-slate-400">
                  Create price alerts and receive notifications when a stock crosses your target.
                </p>
              </div>
              <Link
                href="/login"
                className="rounded-full border border-white/20 bg-white/8 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/12"
              >
                Sign In
              </Link>
            </div>
          ) : alertList.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Bell className="size-8 text-slate-600" />
              <p className="text-sm text-slate-500">No alerts set yet. Create one above.</p>
            </div>
          ) : (
            <FadeIn>
              <ul className="space-y-2">
                {alertList.map((alert) => (
                  <li
                    key={alert.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
                      alert.triggered
                        ? "border-emerald-400/30 bg-emerald-400/8"
                        : "border-white/10 bg-white/4"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {alert.triggered ? (
                        <BellRing className="size-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Bell className="size-4 shrink-0 text-slate-400" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">
                          {alert.symbol}{" "}
                          <span className="font-normal text-slate-400">
                            {alert.direction === "above" ? "rises above" : "falls below"}{" "}
                          </span>
                          {fmtUsd(alert.target_price)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {alert.triggered && (
                        <Badge variant="success">Triggered</Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Delete alert"
                        onClick={() => void handleDelete(alert.id)}
                        className="text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </FadeIn>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
