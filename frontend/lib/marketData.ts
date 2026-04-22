const FINNHUB_BASE_URL = "https://finnhub.io/api/v1";
const ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query";
const CHART_CACHE_TTL_MS = 5 * 60 * 1000;

export interface QuoteData {
  current: number;
  change: number;
  percentChange: number;
}

export interface ChartPoint {
  timestamp: number;
  price: number;
}

interface ChartCacheEntry {
  data: ChartPoint[];
  expiresAt: number;
}

interface FinnhubQuoteResponse {
  c?: number;
  d?: number;
  dp?: number;
}

interface AlphaVantageDailyValue {
  "4. close"?: string;
}

interface AlphaVantageDailyResponse {
  "Time Series (Daily)"?: Record<string, AlphaVantageDailyValue>;
}

const chartCache = new Map<string, ChartCacheEntry>();

function getFinnhubApiKey(): string {
  const key = process.env.NEXT_PUBLIC_FINNHUB_API_KEY ?? process.env.FINNHUB_API_KEY;
  if (!key) {
    throw new Error("Missing Finnhub API key.");
  }
  return key;
}

function getAlphaVantageApiKey(): string {
  const key = process.env.NEXT_PUBLIC_ALPHA_VANTAGE_API_KEY ?? process.env.ALPHA_VANTAGE_API_KEY;
  if (!key) {
    throw new Error("Missing Alpha Vantage API key.");
  }
  return key;
}

function toSymbol(symbol: string): string {
  return symbol.trim().toUpperCase();
}

export async function getQuote(symbol: string): Promise<QuoteData> {
  const normalizedSymbol = toSymbol(symbol);
  const apiKey = getFinnhubApiKey();
  const params = new URLSearchParams({ symbol: normalizedSymbol, token: apiKey });

  let response: Response;
  try {
    response = await fetch(`${FINNHUB_BASE_URL}/quote?${params.toString()}`, {
      cache: "no-store",
    });
  } catch {
    throw new Error(`Failed to fetch Finnhub quote for ${normalizedSymbol}.`);
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch Finnhub quote for ${normalizedSymbol}.`);
  }

  const payload = (await response.json()) as FinnhubQuoteResponse;
  const current = payload.c;
  const change = payload.d;
  const percentChange = payload.dp;

  if (
    typeof current !== "number" ||
    Number.isNaN(current) ||
    typeof change !== "number" ||
    Number.isNaN(change) ||
    typeof percentChange !== "number" ||
    Number.isNaN(percentChange)
  ) {
    throw new Error(`Invalid Finnhub quote response for ${normalizedSymbol}.`);
  }

  return {
    current,
    change,
    percentChange,
  };
}

export async function getChart(symbol: string): Promise<ChartPoint[]> {
  const normalizedSymbol = toSymbol(symbol);
  const cached = chartCache.get(normalizedSymbol);
  const now = Date.now();

  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const apiKey = getAlphaVantageApiKey();
  const params = new URLSearchParams({
    function: "TIME_SERIES_DAILY",
    symbol: normalizedSymbol,
    outputsize: "compact",
    apikey: apiKey,
  });

  try {
    const response = await fetch(`${ALPHA_VANTAGE_BASE_URL}?${params.toString()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as AlphaVantageDailyResponse;
    const series = payload["Time Series (Daily)"];

    if (!series) {
      return [];
    }

    const points = Object.entries(series)
      .map(([date, value]) => {
        const parsedTimestamp = Date.parse(date);
        const parsedPrice = Number(value["4. close"]);

        return {
          timestamp: parsedTimestamp,
          price: parsedPrice,
        };
      })
      .filter((point) => Number.isFinite(point.timestamp) && Number.isFinite(point.price))
      .sort((a, b) => a.timestamp - b.timestamp);

    chartCache.set(normalizedSymbol, {
      data: points,
      expiresAt: now + CHART_CACHE_TTL_MS,
    });

    return points;
  } catch {
    return [];
  }
}
