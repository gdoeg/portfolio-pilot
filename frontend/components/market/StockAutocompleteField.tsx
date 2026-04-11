import { ReactNode } from "react";

import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import { StockSearchResult } from "@/lib/apiClient";

interface StockAutocompleteFieldProps {
  searchQuery: string;
  searchResults: StockSearchResult[];
  selectedSymbol: string | null;
  isSearching: boolean;
  searchError: string | null;
  placeholder: string;
  ariaLabel: string;
  disabled?: boolean;
  required?: boolean;
  leadingIcon?: ReactNode;
  inputClassName?: string;
  onSearchQueryChange: (value: string) => void;
  onSelectResult: (result: StockSearchResult) => Promise<void> | void;
}

export default function StockAutocompleteField({
  searchQuery,
  searchResults,
  selectedSymbol,
  isSearching,
  searchError,
  placeholder,
  ariaLabel,
  disabled = false,
  required = false,
  leadingIcon,
  inputClassName,
  onSearchQueryChange,
  onSelectResult,
}: StockAutocompleteFieldProps) {
  const showDropdown =
    !!searchQuery.trim() &&
    (isSearching || !!searchError || searchResults.length > 0 || selectedSymbol !== searchQuery.trim().toUpperCase());

  return (
    <div className="relative z-20 w-full min-w-0">
      {leadingIcon && (
        <div className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
          {leadingIcon}
        </div>
      )}

      <Input
        value={searchQuery}
        onChange={(e) => onSearchQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && searchResults.length > 0) {
            e.preventDefault();
            void onSelectResult(searchResults[0]);
          }
        }}
        placeholder={placeholder}
        className={cn("w-full min-w-0", leadingIcon && "pl-10", inputClassName)}
        aria-label={ariaLabel}
        autoComplete="off"
        disabled={disabled}
        required={required}
      />

      {showDropdown && (
        <div className="absolute left-0 top-full z-[60] mt-2 w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-950/95 shadow-[0_24px_70px_rgba(2,6,23,0.5)] backdrop-blur-2xl">
          {isSearching ? (
            <div className="px-4 py-3 text-sm text-slate-400">Searching stocks…</div>
          ) : searchError ? (
            <div className="px-4 py-3 text-sm text-red-300">{searchError}</div>
          ) : searchResults.length === 0 ? (
            <div className="px-4 py-3 text-sm text-slate-400">No matching stocks found.</div>
          ) : (
            <ul className="max-h-60 overflow-y-auto py-2">
              {searchResults.map((result) => (
                <li key={`${result.symbol}-${result.region}`}>
                  <button
                    type="button"
                    onClick={() => void onSelectResult(result)}
                    className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-white/8 focus-visible:bg-white/8 focus-visible:outline-none"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{result.symbol}</p>
                      <p className="mt-1 truncate pr-3 text-sm leading-5 text-slate-400">{result.name}</p>
                    </div>
                    <span className="shrink-0 pt-0.5 text-xs uppercase tracking-[0.18em] text-slate-500">
                      {result.region}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}