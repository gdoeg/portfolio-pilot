import { ApiError } from "@/lib/apiClient";

const DEFAULT_ERROR_MESSAGE = "Something went wrong. Please try again.";
const NETWORK_ERROR_MESSAGE = "Unable to reach the server. Please check your connection and try again.";

const ERROR_CODE_MESSAGES: Record<string, string> = {
  EMAIL_ALREADY_EXISTS: "An account with this email already exists.",
  EMAIL_ALREADY_REGISTERED: "An account with this email already exists.",
  INVALID_CREDENTIALS: "Wrong email or password.",
  NOT_AUTHENTICATED: "Please sign in to continue.",
  UNAUTHORIZED: "Please sign in to continue.",
  FORBIDDEN: "You do not have permission to do that.",
  PORTFOLIO_NOT_FOUND: "We couldn't find that portfolio.",
  WATCHLIST_ITEM_NOT_FOUND: "We couldn't find that watchlist item.",
  SYMBOL_REQUIRED: "Please enter a stock symbol.",
  GROQ_API_KEY_MISSING: "The AI assistant is temporarily unavailable. Please try again later.",
};

const DETAIL_MESSAGES: Record<string, string> = {
  "email already registered": ERROR_CODE_MESSAGES.EMAIL_ALREADY_EXISTS,
  "invalid credentials": ERROR_CODE_MESSAGES.INVALID_CREDENTIALS,
  "could not validate credentials": ERROR_CODE_MESSAGES.NOT_AUTHENTICATED,
  "not authenticated": ERROR_CODE_MESSAGES.NOT_AUTHENTICATED,
  "portfolio not found": ERROR_CODE_MESSAGES.PORTFOLIO_NOT_FOUND,
  "watchlist item not found": ERROR_CODE_MESSAGES.WATCHLIST_ITEM_NOT_FOUND,
  "symbol is required": ERROR_CODE_MESSAGES.SYMBOL_REQUIRED,
  "groq_api_key is not set": ERROR_CODE_MESSAGES.GROQ_API_KEY_MISSING,
  "groq api key is not set": ERROR_CODE_MESSAGES.GROQ_API_KEY_MISSING,
  "wrong email/password.": ERROR_CODE_MESSAGES.INVALID_CREDENTIALS,
};

type AxiosLikeError = {
  response?: {
    status?: number;
    data?: {
      detail?: unknown;
      code?: string;
      message?: string;
      error?: string;
    };
  };
  detail?: unknown;
  message?: string;
  status?: number;
};

function normalizeText(value: string): string {
  return value.trim().replace(/[.!]+$/, "").toLowerCase();
}

function looksInternalMessage(message: string): boolean {
  return /api error\s*\d+|\/(api|auth|users|portfolios|alerts|watchlist|stocks|transactions|ai)\b|\bstatus\s*\d{3}\b|\bhttp\s*\d{3}\b/i.test(message);
}

function isNetworkErrorMessage(message: string): boolean {
  return /failed to fetch|networkerror|load failed|network request failed/i.test(message);
}

function extractStatus(error: unknown): number | undefined {
  if (error instanceof ApiError) {
    return error.status;
  }

  const candidate = error as AxiosLikeError | undefined;
  return candidate?.response?.status ?? candidate?.status;
}

function extractErrorCode(detail: unknown, error: unknown): string | undefined {
  if (detail && typeof detail === "object" && "code" in detail && typeof detail.code === "string") {
    return detail.code.toUpperCase();
  }

  const candidate = error as AxiosLikeError | undefined;
  const responseCode = candidate?.response?.data?.code;
  if (typeof responseCode === "string") {
    return responseCode.toUpperCase();
  }

  if (typeof detail === "string" && /^[A-Z0-9_]+$/.test(detail)) {
    return detail.toUpperCase();
  }

  return undefined;
}

function extractDetail(error: unknown): unknown {
  if (error instanceof ApiError) {
    return error.detail;
  }

  const candidate = error as AxiosLikeError | undefined;
  return candidate?.response?.data?.detail ?? candidate?.detail;
}

function extractDetailMessage(detail: unknown, error: unknown): string | undefined {
  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    const firstIssue = detail[0];
    if (firstIssue && typeof firstIssue === "object" && "msg" in firstIssue && typeof firstIssue.msg === "string") {
      return firstIssue.msg;
    }
  }

  if (detail && typeof detail === "object") {
    if ("message" in detail && typeof detail.message === "string") {
      return detail.message;
    }

    if ("detail" in detail && typeof detail.detail === "string") {
      return detail.detail;
    }

    if ("error" in detail && typeof detail.error === "string") {
      return detail.error;
    }
  }

  const candidate = error as AxiosLikeError | undefined;
  if (typeof candidate?.response?.data?.message === "string") {
    return candidate.response.data.message;
  }

  if (typeof candidate?.response?.data?.error === "string") {
    return candidate.response.data.error;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return undefined;
}

function getStatusFallback(status: number | undefined): string | undefined {
  if (status === 401) {
    return ERROR_CODE_MESSAGES.NOT_AUTHENTICATED;
  }

  if (status === 403) {
    return ERROR_CODE_MESSAGES.FORBIDDEN;
  }

  if (status === 404) {
    return "We couldn't find what you requested.";
  }

  if (status === 429) {
    return "Too many requests. Please wait a moment and try again.";
  }

  if (status !== undefined && status >= 500) {
    return "Something went wrong on our side. Please try again.";
  }

  return undefined;
}

export function getUserFriendlyError(error: unknown, fallback = DEFAULT_ERROR_MESSAGE): string {
  const detail = extractDetail(error);
  const status = extractStatus(error);
  const errorCode = extractErrorCode(detail, error);

  if (errorCode && ERROR_CODE_MESSAGES[errorCode]) {
    return ERROR_CODE_MESSAGES[errorCode];
  }

  const detailMessage = extractDetailMessage(detail, error);
  if (detailMessage) {
    const normalizedDetailMessage = normalizeText(detailMessage);
    if (DETAIL_MESSAGES[normalizedDetailMessage]) {
      return DETAIL_MESSAGES[normalizedDetailMessage];
    }

    if (isNetworkErrorMessage(detailMessage)) {
      return NETWORK_ERROR_MESSAGE;
    }

    if (!(error instanceof ApiError) && !looksInternalMessage(detailMessage)) {
      return detailMessage;
    }
  }

  return getStatusFallback(status) ?? fallback;
}