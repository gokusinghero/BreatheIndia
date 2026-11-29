/**
 * Open-Meteo Air Quality & Geocoding API clients with safe URL building,
 * rate limiting, bounded coordinate-keyed response cache, and AbortController timeouts.
 */

import { MAX_CITY_NAME_LEN } from "../constants/scientific";
import type { AirData, City } from "../types/telemetry";
import { parseOpenMeteoAirData, type OpenMeteoAirPayload } from "../utils/airDataParser";
import { DEFAULT_TIMEOUT_MS, buildSafeUrl, fetchJson } from "../utils/http";
import { RateLimiter, sanitizeObjectDeep, sanitizeText, validateCoordinates } from "../utils/security";

/** Coordinate cache entry time-to-live (3 minutes). */
export const AIR_QUALITY_CACHE_TTL_MS = 3 * 60 * 1000;
/** Maximum number of coordinate snapshots retained in the in-memory cache. */
export const MAX_CACHE_ENTRIES = 50;

const COORD_CACHE_PRECISION = 2;
const MIN_SEARCH_QUERY_LEN = 2;
const SEARCH_RESULT_LIMIT = 8;

const telemetryRateLimiter = new RateLimiter({ maxRequests: 30, windowMs: 60000, cooldownMs: 0 });
const searchRateLimiter = new RateLimiter({ maxRequests: 20, windowMs: 60000, cooldownMs: 250 });

interface CacheEntry {
  readonly data: AirData;
  readonly timestamp: number;
}

const airQualityCache = new Map<string, CacheEntry>();

function createAbortError(): Error {
  return Object.assign(new Error("Request aborted"), { name: "AbortError" });
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return val !== null && typeof val === "object" && !Array.isArray(val);
}

/**
 * Clear all cached Open-Meteo telemetry entries.
 *
 * @returns Nothing.
 */
export function clearAirQualityCache(): void {
  airQualityCache.clear();
}

function writeBoundedCache(cacheKey: string, data: AirData): void {
  const now = Date.now();
  for (const [k, entry] of airQualityCache) {
    if (now - entry.timestamp >= AIR_QUALITY_CACHE_TTL_MS) airQualityCache.delete(k);
  }
  if (airQualityCache.has(cacheKey)) airQualityCache.delete(cacheKey);
  while (airQualityCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = airQualityCache.keys().next().value;
    if (oldestKey === undefined) break;
    airQualityCache.delete(oldestKey);
  }
  airQualityCache.set(cacheKey, { data, timestamp: now });
}

/**
 * Fetch live air quality and local diurnal hourly trend from Open-Meteo.
 *
 * @param lat - Target latitude in decimal degrees.
 * @param lon - Target longitude in decimal degrees.
 * @param options - Optional abort signal, cache bypass flag, and custom rate limiter.
 * @returns Normalized `AirData` snapshot.
 */
export async function fetchLiveAirQuality(
  lat: number,
  lon: number,
  options: { signal?: AbortSignal; bypassCache?: boolean; rateLimiter?: RateLimiter } = {}
): Promise<AirData> {
  if (options.signal?.aborted) throw createAbortError();

  const coords = validateCoordinates(lat, lon);
  if (!coords.valid || coords.lat === null || coords.lon === null) {
    throw new Error("Invalid coordinates supplied for air quality lookup");
  }

  const cacheKey = `${coords.lat.toFixed(COORD_CACHE_PRECISION)},${coords.lon.toFixed(COORD_CACHE_PRECISION)}`;
  if (!options.bypassCache) {
    const cached = airQualityCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < AIR_QUALITY_CACHE_TTL_MS) return cached.data;
    if (cached) airQualityCache.delete(cacheKey);
  }

  const limiter = options.rateLimiter ?? telemetryRateLimiter;
  if (!limiter.tryAcquire().allowed) {
    throw new Error("Rate limit exceeded. Please wait before refreshing.");
  }

  const url = buildSafeUrl("https://air-quality-api.open-meteo.com/v1/air-quality", {
    latitude: coords.lat,
    longitude: coords.lon,
    current: "us_aqi,pm10,pm2_5,nitrogen_dioxide,sulphur_dioxide,ozone,carbon_monoxide",
    hourly: "us_aqi,pm2_5",
    forecast_days: 1,
    timezone: "auto"
  });
  const raw = await fetchJson<unknown>(url, { signal: options.signal }, DEFAULT_TIMEOUT_MS, "Air quality service");
  const clean = sanitizeObjectDeep(raw);
  const parsed = parseOpenMeteoAirData(isPlainObject(clean) ? (clean as OpenMeteoAirPayload) : null);
  writeBoundedCache(cacheKey, parsed);
  return parsed;
}

/**
 * Search cities via Open-Meteo Geocoding API with sanitization and rate limiting.
 *
 * @param rawQuery - User-entered city search string.
 * @param options - Optional rate limiter and abort signal overrides.
 * @returns Array of sanitized matching `City` stations.
 */
export async function searchCitiesAPI(
  rawQuery: string,
  options: { rateLimiter?: RateLimiter; signal?: AbortSignal } = {}
): Promise<City[]> {
  if (options.signal?.aborted) throw createAbortError();

  const query = sanitizeText(rawQuery, MAX_CITY_NAME_LEN);
  if (query.length < MIN_SEARCH_QUERY_LEN) return [];

  const limiter = options.rateLimiter ?? searchRateLimiter;
  if (!limiter.tryAcquire().allowed) throw new Error("Search rate limit reached. Please wait a moment.");

  const url = buildSafeUrl("https://geocoding-api.open-meteo.com/v1/search", {
    name: query,
    count: SEARCH_RESULT_LIMIT,
    language: "en",
    format: "json"
  });
  const raw = await fetchJson<unknown>(url, { signal: options.signal }, DEFAULT_TIMEOUT_MS, "Search service");
  const clean = sanitizeObjectDeep(raw);
  const rawResults = isPlainObject(clean) ? clean.results : null;
  if (!Array.isArray(rawResults)) return [];

  return rawResults
    .filter((item): item is Record<string, unknown> => isPlainObject(item) && validateCoordinates(item.latitude, item.longitude).valid)
    .map((item) => ({
      name: sanitizeText(item.name, MAX_CITY_NAME_LEN),
      state: sanitizeText(item.admin1 || item.country || "", MAX_CITY_NAME_LEN),
      country: sanitizeText(item.country || "", MAX_CITY_NAME_LEN),
      lat: Number(item.latitude),
      lon: Number(item.longitude)
    }))
    .filter((item) => item.name.length > 0);
}
