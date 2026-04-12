import { useEffect, useRef, useState } from "react";

import { ApiError, stocks, StockSearchResult } from "@/lib/apiClient";

export const MIN_SEARCH_QUERY_LENGTH = 2;
export const SEARCH_DEBOUNCE_MS = 600;
export const SEARCH_CACHE_TTL_MS = 60_000;

interface CachedSearchResults {
  results: StockSearchResult[];
  cachedAt: number;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.status === 429) {
    return "Too many requests. Please wait a moment.";
  }

  return fallback;
}

interface UseStockSymbolSearchResult {
  searchResults: StockSearchResult[];
  isSearching: boolean;
  searchError: string | null;
}

export function useStockSymbolSearch(
  searchQuery: string,
  selectedSymbol: string | null,
): UseStockSymbolSearchResult {
  const [searchResults, setSearchResults] = useState<StockSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const cachedResultsRef = useRef<Map<string, CachedSearchResults>>(new Map());
  const inFlightQueryRef = useRef<string | null>(null);

  useEffect(() => {
    const trimmedQuery = searchQuery.trim();
    const normalizedQuery = trimmedQuery.toUpperCase();

    if (
      trimmedQuery.length < MIN_SEARCH_QUERY_LENGTH ||
      normalizedQuery === selectedSymbol
    ) {
      setSearchResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const cachedResults = cachedResultsRef.current.get(normalizedQuery);
    if (cachedResults) {
      const isCacheFresh = Date.now() - cachedResults.cachedAt < SEARCH_CACHE_TTL_MS;
      if (isCacheFresh) {
        setSearchResults(cachedResults.results);
        setSearchError(null);
        setIsSearching(false);
        return;
      }

      cachedResultsRef.current.delete(normalizedQuery);
    }

    let isDisposed = false;
    const abortController = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      if (inFlightQueryRef.current === normalizedQuery) {
        return;
      }

      inFlightQueryRef.current = normalizedQuery;
      setIsSearching(true);
      setSearchError(null);

      try {
        const matches = await stocks.search(trimmedQuery, { signal: abortController.signal });
        if (!isDisposed) {
          cachedResultsRef.current.set(normalizedQuery, {
            results: matches,
            cachedAt: Date.now(),
          });
          setSearchResults(matches);
        }
      } catch (error) {
        if (abortController.signal.aborted) {
          return;
        }

        if (!isDisposed) {
          setSearchResults([]);
          setSearchError(getErrorMessage(error, "Unable to search stocks right now."));
        }
      } finally {
        if (inFlightQueryRef.current === normalizedQuery) {
          inFlightQueryRef.current = null;
        }

        if (!isDisposed) {
          setIsSearching(false);
        }
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      isDisposed = true;
      abortController.abort();
      window.clearTimeout(timeoutId);
    };
  }, [searchQuery, selectedSymbol]);

  return {
    searchResults,
    isSearching,
    searchError,
  };
}