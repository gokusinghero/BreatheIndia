/**
 * Debounced city search state combining curated Indian stations with Open-Meteo geocoding.
 */

import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { POPULAR_CITIES } from "../data/cities";
import { searchCitiesAPI } from "../services/airQualityApi";
import type { City } from "../types/telemetry";
import { sanitizeErrorMessage } from "../utils/security";

const SEARCH_DEBOUNCE_MS = 280;
const MIN_REMOTE_QUERY_LEN = 2;

/** Return shape of `useCitySearch`. */
export interface CitySearchState {
  /** Current search query string entered by the user. */
  readonly query: string;
  /** Setter updating the search query string. */
  readonly setQuery: React.Dispatch<React.SetStateAction<string>>;
  /** True while a debounced Open-Meteo geocoding lookup is in flight. */
  readonly searching: boolean;
  /** Sanitized geocoding error message when remote search fails, or `null`. */
  readonly searchErr: string | null;
  /** Matching remote geocoding stations or filtered popular Indian cities. */
  readonly displayedList: readonly City[];
}

/**
 * Manage city filter text, debounced Open-Meteo geocoding lookup, and AbortController cleanup.
 *
 * @param isOpen - Whether the city search modal dialog is currently open.
 * @returns City search query, loading/error indicators, and filtered station results.
 */
export function useCitySearch(isOpen: boolean): CitySearchState {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<City[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setResults([]);
    setSearchErr(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const trimmed = query.trim();
    if (trimmed.length < MIN_REMOTE_QUERY_LEN) {
      setResults([]);
      setSearching(false);
      setSearchErr(null);
      return undefined;
    }

    const controller = new AbortController();
    setSearching(true);
    setSearchErr(null);

    const timer = setTimeout(async () => {
      try {
        const fetched = await searchCitiesAPI(trimmed, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setResults(fetched);
          setSearching(false);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setSearchErr(sanitizeErrorMessage(err));
          setSearching(false);
        }
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  const filteredPopular = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return POPULAR_CITIES;
    return POPULAR_CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
    );
  }, [query]);

  const displayedList =
    query.trim().length >= MIN_REMOTE_QUERY_LEN && results.length > 0 ? results : filteredPopular;

  return { query, setQuery, searching, searchErr, displayedList };
}
