import { useEffect, useState } from "react";

import { stocks, StockSearchResult } from "@/lib/apiClient";

export const SEARCH_DEBOUNCE_MS = 300;

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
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

  useEffect(() => {
    const trimmedQuery = searchQuery.trim();
    if (!trimmedQuery || trimmedQuery.toUpperCase() === selectedSymbol) {
      setSearchResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    let isDisposed = false;
    const timeoutId = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);

      try {
        const matches = await stocks.search(trimmedQuery);
        if (!isDisposed) {
          setSearchResults(matches);
        }
      } catch (error) {
        if (!isDisposed) {
          setSearchResults([]);
          setSearchError(getErrorMessage(error, "Unable to search stocks right now."));
        }
      } finally {
        if (!isDisposed) {
          setIsSearching(false);
        }
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      isDisposed = true;
      window.clearTimeout(timeoutId);
    };
  }, [searchQuery, selectedSymbol]);

  return {
    searchResults,
    isSearching,
    searchError,
  };
}