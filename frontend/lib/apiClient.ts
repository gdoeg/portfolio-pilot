/**
 * API client for communicating with the PortfolioPilot backend.
 *
 * TODO: Add request retry logic
 * TODO: Add request cancellation (AbortController)
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

if (!API_URL && process.env.NODE_ENV === "development") {
  console.warn(
    "NEXT_PUBLIC_API_URL is undefined. Frontend API requests will use relative paths until it is configured."
  );
}

function buildApiUrl(path: string): string {
  return `${API_URL}/api${path}`;
}

export async function getHealth() {
  const res = await fetch(`${API_URL}/`);
  if (!res.ok) throw new Error("Failed to fetch health");
  return res.json();
}

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pp_token");
}

export function setToken(token: string): void {
  localStorage.setItem("pp_token", token);
}

export function clearToken(): void {
  localStorage.removeItem("pp_token");
}

// ---------------------------------------------------------------------------
// Core fetch wrapper
// ---------------------------------------------------------------------------

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

export class ApiError extends Error {
  status: number;
  detail: string;
  path: string;

  constructor(status: number, path: string, detail: string) {
    super(`API error ${status} on ${path}: ${detail}`);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.path = path;
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { params, ...init } = options;

  let url = buildApiUrl(path);
  if (params) {
    const searchParams = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    );
    url = `${url}?${searchParams.toString()}`;
  }

  const token = getToken();
  const authHeader: Record<string, string> = token
    ? { Authorization: `Bearer ${token}` }
    : {};

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...authHeader,
      ...init.headers,
    },
    ...init,
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    let detail = errorBody || response.statusText;

    if (errorBody) {
      try {
        const parsed = JSON.parse(errorBody) as { detail?: string | { msg?: string }[] };
        if (typeof parsed.detail === "string") {
          detail = parsed.detail;
        } else if (Array.isArray(parsed.detail) && parsed.detail[0]?.msg) {
          detail = parsed.detail[0].msg;
        }
      } catch {
        detail = errorBody;
      }
    }

    throw new ApiError(response.status, path, detail);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  return response.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
}

export interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  username: string | null;
  cash_balance: number;
  email_notifications_enabled: boolean;
  updated_at: string;
}

export interface UserProfileUpdatePayload {
  first_name?: string;
  last_name?: string;
  username?: string;
  password?: string;
  email_notifications_enabled?: boolean;
}

export const auth = {
  /**
   * POST /api/auth/login
   * The backend uses OAuth2PasswordRequestForm, so we must send form-encoded data
   * with fields `username` (email) and `password`.
   */
  login: (email: string, password: string) => {
    const body = new URLSearchParams({ username: email, password });
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: body.toString(),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  },

  /** POST /api/auth/register */
  register: (payload: RegisterPayload) =>
    request<UserProfile>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** GET /api/auth/me */
  me: () => request<UserProfile>("/auth/me"),
};

export const users = {
  /** PUT /api/users/me */
  updateMe: (payload: UserProfileUpdatePayload) =>
    request<UserProfile>("/users/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

// ---------------------------------------------------------------------------
// Portfolios
// ---------------------------------------------------------------------------

/** Matches the backend PortfolioRead schema */
export interface Portfolio {
  id: string;
  name: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface HoldingPerformance {
  symbol: string;
  shares: number;
  avg_cost: number;
  total_invested: number;
  current_price: number | null;
  current_value: number | null;
  unrealized_gain_loss: number | null;
}

export interface PortfolioPerformance {
  holdings: HoldingPerformance[];
  totals: {
    total_invested: number;
    total_current_value: number | null;
    total_unrealized_gain_loss: number | null;
  };
}

export const portfolios = {
  /** GET /api/portfolios */
  list: () => request<Portfolio[]>("/portfolios/"),

  /** POST /api/portfolios */
  create: (name: string) =>
    request<Portfolio>("/portfolios/", { method: "POST", body: JSON.stringify({ name }) }),

  /** GET /api/portfolios/:id/performance */
  getPerformance: (id: string) =>
    request<PortfolioPerformance>(`/portfolios/${id}/performance`),
};

// ---------------------------------------------------------------------------
// AI Assistant
// ---------------------------------------------------------------------------

export interface AiInsightRequest {
  total_value: number;
  total_unrealized_gain_loss: number;
  daily_change_percent?: number | null;
  top_holdings: { symbol: string; weight: number }[];
  allocation: Record<string, number>;
}

export interface AiInsightResponse {
  summary: string;
  provider: string;
  used_fallback: boolean;
}

export interface AiAnalyzeRequest {
  question: string;
  portfolio: {
    total_value: number;
    total_unrealized_gain_loss: number;
    daily_change_percent?: number | null;
    top_holdings: { symbol: string; weight: number }[];
    allocation: Record<string, number>;
  };
}

export interface AiAnalyzeResponse {
  response: string;
  trade_confirmation?: string | null;
  trade?: TransactionExecutionResponse | null;
}

export interface AiConversationMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface AiConversationHistoryResponse {
  conversation_id: string | null;
  messages: AiConversationMessage[];
}

export const ai = {
  /** POST /api/ai/insights */
  getInsights: (payload: AiInsightRequest) =>
    request<AiInsightResponse>("/ai/insights", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** POST /api/ai/analyze */
  analyze: (payload: AiAnalyzeRequest) =>
    request<AiAnalyzeResponse>("/ai/analyze", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** POST /api/ai/guest-analyze (no auth required) */
  analyzeGuest: (question: string) =>
    request<{ response: string }>("/ai/guest-analyze", {
      method: "POST",
      body: JSON.stringify({ question }),
    }),

  /** GET /api/ai/conversation */
  getConversationHistory: () => request<AiConversationHistoryResponse>("/ai/conversation"),
};

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export interface TransactionCreate {
  portfolio_id: string;
  symbol: string;
  transaction_type: "buy" | "sell";
  quantity: number;
  price_per_share?: number;
  transaction_date?: string;
}

export interface TransactionRead {
  id: string;
  portfolio_id: string;
  symbol: string;
  transaction_type: "buy" | "sell";
  quantity: number;
  price_per_share: number;
  transaction_date: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionExecutionResponse {
  portfolio_id?: string;
  portfolio_name?: string;
  transaction: TransactionRead;
  cash_balance: number;
  portfolio_performance: PortfolioPerformance;
}

export const transactions = {
  /** GET /api/transactions */
  list: (portfolioId?: string) =>
    request<TransactionRead[]>("/transactions/", {
      params: portfolioId ? { portfolio_id: portfolioId } : undefined,
    }),

  /** POST /api/transactions */
  create: (payload: TransactionCreate) =>
    request<TransactionExecutionResponse>("/transactions/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

// ---------------------------------------------------------------------------
// Stocks / Market
// ---------------------------------------------------------------------------

export interface StockQuote {
  symbol: string;
  price: number;
  change: number | null;
}

export interface StockSearchResult {
  symbol: string;
  name: string;
  region: string;
}

export interface StockHistoryPoint {
  date: string;
  price: number;
}

export interface WatchlistItem {
  symbol: string;
}

export const stocks = {
  /** GET /api/stocks/search?q=... */
  search: (query: string, init?: Pick<RequestInit, "signal">) =>
    request<StockSearchResult[]>("/stocks/search", {
      ...init,
      params: { q: query },
    }),

  /** GET /api/stocks/{symbol} */
  getQuote: (symbol: string) => request<StockQuote>(`/stocks/${symbol.toUpperCase()}`),

  /** GET /api/stocks/{symbol}/history */
  getHistory: (symbol: string) =>
    request<StockHistoryPoint[]>(`/stocks/${symbol.toUpperCase()}/history`),
};

export const watchlist = {
  /** GET /api/watchlist */
  list: () => request<WatchlistItem[]>("/watchlist/"),

  /** POST /api/watchlist */
  add: (payload: WatchlistItem) =>
    request<WatchlistItem>("/watchlist/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** DELETE /api/watchlist/{symbol} */
  remove: (symbol: string) =>
    request<void>(`/watchlist/${symbol.toUpperCase()}`, {
      method: "DELETE",
    }),
};

// ---------------------------------------------------------------------------
// Alerts
// ---------------------------------------------------------------------------

export interface PriceAlert {
  id: string;
  user_id: string;
  symbol: string;
  target_price: number;
  direction: "above" | "below";
  triggered: boolean;
  created_at: string;
  updated_at: string;
}

export interface PriceAlertCreate {
  symbol: string;
  target_price: number;
  direction: "above" | "below";
}

export const alerts = {
  /** GET /api/alerts */
  list: () => request<PriceAlert[]>("/alerts/"),

  /** POST /api/alerts */
  create: (payload: PriceAlertCreate) =>
    request<PriceAlert>("/alerts/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  /** DELETE /api/alerts/{id} */
  delete: (id: string) =>
    request<void>(`/alerts/${id}`, {
      method: "DELETE",
    }),
};
