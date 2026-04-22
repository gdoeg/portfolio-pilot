import { stocks } from "@/lib/apiClient";

const HISTORY_CACHE_TTL_MS = 5 * 60 * 1000;

export interface PortfolioTransactionInput {
  symbol: string;
  quantity: number;
  type: "buy" | "sell" | "BUY" | "SELL";
  date: string | number;
}

export interface PortfolioValuePoint {
  date: number;
  value: number;
}

interface NormalizedHistoryPoint {
  timestamp: number;
  price: number;
}

interface HistoryCacheEntry {
  data: NormalizedHistoryPoint[];
  expiresAt: number;
}

const symbolHistoryCache = new Map<string, HistoryCacheEntry>();

function normalizeSymbol(symbol: string): string {
  return symbol.trim().toUpperCase();
}

function toTimestamp(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return raw;
  }

  if (typeof raw === "string") {
    const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;
    const parsed = dateOnlyPattern.test(raw)
      ? new Date(`${raw}T00:00:00Z`).getTime()
      : new Date(raw).getTime();
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function normalizeHistory(payload: unknown[]): NormalizedHistoryPoint[] {
  const points = payload
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const maybePoint = item as { timestamp?: unknown; date?: unknown; price?: unknown };
      const timestamp = toTimestamp(maybePoint.timestamp ?? maybePoint.date);
      const rawPrice = maybePoint.price;
      const price = typeof rawPrice === "number" ? rawPrice : Number(rawPrice);

      if (!Number.isFinite(price) || timestamp === null) {
        return null;
      }

      return { timestamp, price };
    })
    .filter((point): point is NormalizedHistoryPoint => point !== null)
    .sort((a, b) => a.timestamp - b.timestamp);

  return points;
}

function extractHistoryArray(payload: unknown): unknown[] {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (payload && typeof payload === "object") {
    const maybeWrapped = payload as { data?: unknown };
    if (Array.isArray(maybeWrapped.data)) {
      return maybeWrapped.data;
    }
  }

  return [];
}

async function getSymbolHistory(symbol: string): Promise<NormalizedHistoryPoint[]> {
  const normalizedSymbol = normalizeSymbol(symbol);
  const now = Date.now();
  const cached = symbolHistoryCache.get(normalizedSymbol);

  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  let rawResponse: unknown;
  try {
    rawResponse = (await stocks.getHistory(normalizedSymbol)) as unknown;
  } catch (error) {
    console.warn("[portfolioPerformance] Failed to fetch symbol history", {
      symbol: normalizedSymbol,
      error,
    });
    symbolHistoryCache.set(normalizedSymbol, {
      data: [],
      expiresAt: now + HISTORY_CACHE_TTL_MS,
    });
    return [];
  }
  console.log("[portfolioPerformance] stocks.getHistory raw response", {
    symbol: normalizedSymbol,
    isArray: Array.isArray(rawResponse),
    response: rawResponse,
  });

  const payload = extractHistoryArray(rawResponse);
  if (!Array.isArray(rawResponse)) {
    console.warn("[portfolioPerformance] Non-array history response; attempting wrapped data extraction", {
      symbol: normalizedSymbol,
      hasDataArray: payload.length > 0,
    });
  }

  const normalized = normalizeHistory(payload);
  console.log("[portfolioPerformance] normalized history", {
    symbol: normalizedSymbol,
    points: normalized,
  });

  symbolHistoryCache.set(normalizedSymbol, {
    data: normalized,
    expiresAt: now + HISTORY_CACHE_TTL_MS,
  });

  return normalized;
}

export async function buildPortfolioPerformanceSeries(
  transactions: PortfolioTransactionInput[]
): Promise<PortfolioValuePoint[]> {
  const normalizedTransactions = transactions
    .map((tx) => {
      const symbol = normalizeSymbol(tx.symbol);
      const timestamp = toTimestamp(tx.date);
      const normalizedType = String(tx.type).trim().toLowerCase();
      const quantity = Number(tx.quantity);

      if (
        symbol.length === 0 ||
        timestamp === null ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        (normalizedType !== "buy" && normalizedType !== "sell")
      ) {
        return null;
      }

      return {
        symbol,
        quantity,
        type: normalizedType as "buy" | "sell",
        timestamp,
      };
    })
    .filter(
      (tx): tx is { symbol: string; quantity: number; type: "buy" | "sell"; timestamp: number } =>
        tx !== null
    )
    .sort((a, b) => a.timestamp - b.timestamp);

  if (normalizedTransactions.length === 0) {
    return [];
  }

  const uniqueSymbols = Array.from(new Set(normalizedTransactions.map((tx) => tx.symbol)));
  const historyEntries = await Promise.all(
    uniqueSymbols.map(async (symbol) => {
      const history = await getSymbolHistory(symbol);
      return [symbol, history] as const;
    })
  );

  const allHistoriesEmpty = historyEntries.every(([, history]) => history.length === 0);
  if (allHistoriesEmpty) {
    console.warn("[portfolioPerformance] All symbol histories are empty; cannot build portfolio series from transactions", {
      symbols: uniqueSymbols,
    });
    return [];
  }

  const mergedTimestamps = Array.from(
    new Set(
      historyEntries.flatMap(([, history]) => history.map((point) => point.timestamp))
    )
  ).sort((a, b) => a - b);

  console.log("[portfolioPerformance] merged timestamps", {
    count: mergedTimestamps.length,
    timestamps: mergedTimestamps,
  });

  if (mergedTimestamps.length === 0) {
    console.error("[portfolioPerformance] Histories exist but merged timestamps are empty", {
      symbols: uniqueSymbols,
      historyLengths: historyEntries.map(([symbol, history]) => ({ symbol, length: history.length })),
    });
    return [];
  }

  const stateBySymbol = new Map<
    string,
    {
      quantity: number;
      lastPrice: number | null;
      priceCursor: number;
      history: NormalizedHistoryPoint[];
    }
  >();

  historyEntries.forEach(([symbol, history]) => {
    stateBySymbol.set(symbol, {
      quantity: 0,
      lastPrice: null,
      priceCursor: 0,
      history,
    });
  });

  const series: PortfolioValuePoint[] = [];
  let txCursor = 0;
  let runningValue = 0;

  mergedTimestamps.forEach((timestamp) => {
    uniqueSymbols.forEach((symbol) => {
      const state = stateBySymbol.get(symbol);
      if (!state) {
        return;
      }

      while (state.priceCursor < state.history.length && state.history[state.priceCursor].timestamp <= timestamp) {
        const nextPrice = state.history[state.priceCursor].price;

        if (state.quantity !== 0) {
          if (state.lastPrice === null) {
            runningValue += state.quantity * nextPrice;
          } else {
            runningValue += state.quantity * (nextPrice - state.lastPrice);
          }
        }

        state.lastPrice = nextPrice;
        state.priceCursor += 1;
      }
    });

    while (txCursor < normalizedTransactions.length && normalizedTransactions[txCursor].timestamp <= timestamp) {
      const tx = normalizedTransactions[txCursor];
      const state = stateBySymbol.get(tx.symbol);

      if (state) {
        const signedQuantity = tx.type === "buy" ? tx.quantity : -tx.quantity;
        state.quantity += signedQuantity;

        if (state.lastPrice !== null) {
          runningValue += signedQuantity * state.lastPrice;
        }
      }

      txCursor += 1;
    }

    series.push({
      date: timestamp,
      value: runningValue,
    });
  });

  console.log("[portfolioPerformance] final computed series (pre-filter)", {
    points: series,
  });

  if (mergedTimestamps.length > 0 && series.length > 0 && series.every((point) => point.value === 0)) {
    console.warn("[portfolioPerformance] Computed series has timestamps but all values are 0", {
      symbols: uniqueSymbols,
      transactions: normalizedTransactions,
      mergedTimestampCount: mergedTimestamps.length,
    });
  }

  return series;
}
