/**
 * API client for communicating with the PortfolioPilot backend.
 *
 * TODO: Add auth token injection (Bearer token from session / cookie)
 * TODO: Add request retry logic
 * TODO: Add request cancellation (AbortController)
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

// ---------------------------------------------------------------------------
// Core fetch wrapper
// ---------------------------------------------------------------------------

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { params, ...init } = options;

  let url = `${BASE_URL}${path}`;
  if (params) {
    const searchParams = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    );
    url = `${url}?${searchParams.toString()}`;
  }

  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      // TODO: Inject Authorization header from auth session
      // Authorization: `Bearer ${getAccessToken()}`,
      ...init.headers,
    },
    ...init,
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(
      `API error ${response.status} on ${path}: ${errorBody || response.statusText}`
    );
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

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export const auth = {
  /** POST /api/auth/login */
  login: (payload: LoginPayload) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(payload) }),

  /** POST /api/auth/register */
  register: (payload: LoginPayload & { first_name: string; last_name: string }) =>
    request<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  /** POST /api/auth/logout */
  logout: () => request<void>("/auth/logout", { method: "POST" }),
};

// ---------------------------------------------------------------------------
// Portfolios
// ---------------------------------------------------------------------------

export interface Portfolio {
  id: string;
  name: string;
  description?: string;
  total_value: number;
  change_percent: number;
  asset_count: number;
  created_at: string;
}

export interface Holding {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  current_price: number;
  total_value: number;
  change_percent: number;
  allocation_percent: number;
}

export const portfolios = {
  /** GET /api/portfolios */
  list: () => request<Portfolio[]>("/portfolios"),

  /** GET /api/portfolios/:id */
  get: (id: string) => request<Portfolio>(`/portfolios/${id}`),

  /** GET /api/portfolios/:id/holdings */
  getHoldings: (id: string) => request<Holding[]>(`/portfolios/${id}/holdings`),

  /** GET /api/portfolios/:id/performance */
  getPerformance: (id: string, period?: string) =>
    request<{ date: string; value: number }[]>(`/portfolios/${id}/performance`, {
      params: period ? { period } : undefined,
    }),

  /** GET /api/portfolios/:id/allocation */
  getAllocation: (id: string) =>
    request<{ label: string; percentage: number }[]>(`/portfolios/${id}/allocation`),

  /** POST /api/portfolios */
  create: (data: Partial<Portfolio>) =>
    request<Portfolio>("/portfolios", { method: "POST", body: JSON.stringify(data) }),

  /** PATCH /api/portfolios/:id */
  update: (id: string, data: Partial<Portfolio>) =>
    request<Portfolio>(`/portfolios/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  /** DELETE /api/portfolios/:id */
  remove: (id: string) => request<void>(`/portfolios/${id}`, { method: "DELETE" }),
};

// ---------------------------------------------------------------------------
// AI Assistant
// ---------------------------------------------------------------------------

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  portfolio_id?: string;
}

export interface ChatResponse {
  message: ChatMessage;
  // TODO: Include referenced holdings / data points
}

export const ai = {
  /** POST /api/ai/chat */
  chat: (payload: ChatRequest) =>
    request<ChatResponse>("/ai/chat", { method: "POST", body: JSON.stringify(payload) }),
};

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export interface DashboardStats {
  total_value: string;
  total_change_percent: number;
  total_gain: string;
  portfolio_count: number;
}

export const dashboard = {
  /** GET /api/dashboard/stats */
  getStats: () => request<DashboardStats>("/dashboard/stats"),
};
