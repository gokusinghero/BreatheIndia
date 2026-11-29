/**
 * Runtime schema type guards and sanitizers for persisted City and AirData telemetry snapshots.
 */

import {
  MAX_CITY_META_LEN,
  MAX_CITY_NAME_LEN,
  MAX_TREND_POINTS
} from "../constants/scientific";
import type { AirData, City, HourlyTrendPoint, RegionType } from "../types/telemetry";
import { sanitizeText, validateCoordinates } from "./security";

const VALID_REGION_TYPES = new Set<RegionType>([
  "indo-gangetic",
  "industrial",
  "coastal",
  "peninsular",
  "traffic",
  "urban"
]);

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function isNonNegativeNumber(val: unknown): val is number {
  return typeof val === "number" && Number.isFinite(val) && val >= 0;
}

function isCleanOptionalString(val: unknown, maxLen: number): boolean {
  if (val === undefined) return true;
  if (typeof val !== "string" || val.length > maxLen) return false;
  return sanitizeText(val, maxLen) === val.trim();
}

function isValidTrendPoint(val: unknown): val is HourlyTrendPoint {
  if (!isPlainRecord(val)) return false;
  return typeof val.time === "string" && isNonNegativeNumber(val.aqi) && isNonNegativeNumber(val.pm25);
}

/**
 * Runtime type guard for persisted City entries requiring sanitized non-empty name,
 * clean state string, valid optional metadata fields, and valid coordinates.
 *
 * @param val - Unknown parsed JSON value to validate.
 * @returns True if `val` conforms to `City`.
 */
export function isValidCity(val: unknown): val is City {
  if (!isPlainRecord(val)) return false;
  if (typeof val.name !== "string" || val.name.trim().length > MAX_CITY_NAME_LEN) return false;
  const cleanName = sanitizeText(val.name, MAX_CITY_NAME_LEN);
  if (cleanName.length === 0 || cleanName !== val.name.trim()) return false;
  if (typeof val.state !== "string" || !isCleanOptionalString(val.state, MAX_CITY_NAME_LEN)) return false;
  if (!isCleanOptionalString(val.country, MAX_CITY_NAME_LEN)) return false;
  if (!isCleanOptionalString(val.smogDrivers, MAX_CITY_META_LEN)) return false;
  if (!isCleanOptionalString(val.localTip, MAX_CITY_META_LEN)) return false;
  if (val.regionType !== undefined && (typeof val.regionType !== "string" || !VALID_REGION_TYPES.has(val.regionType as RegionType))) {
    return false;
  }
  return validateCoordinates(val.lat, val.lon).valid;
}

/**
 * Return a sanitized copy of a validated City record with clamped/cleaned text fields.
 *
 * @param city - Validated city profile to sanitize.
 * @returns Sanitized immutable City profile.
 */
export function sanitizeCity(city: City): City {
  const regionType =
    city.regionType && VALID_REGION_TYPES.has(city.regionType) ? city.regionType : undefined;
  return {
    name: sanitizeText(city.name, MAX_CITY_NAME_LEN),
    state: sanitizeText(city.state, MAX_CITY_NAME_LEN),
    ...(city.country !== undefined ? { country: sanitizeText(city.country, MAX_CITY_NAME_LEN) } : {}),
    lat: city.lat,
    lon: city.lon,
    ...(regionType ? { regionType } : {}),
    ...(city.smogDrivers !== undefined ? { smogDrivers: sanitizeText(city.smogDrivers, MAX_CITY_META_LEN) } : {}),
    ...(city.localTip !== undefined ? { localTip: sanitizeText(city.localTip, MAX_CITY_META_LEN) } : {})
  };
}

/**
 * Runtime type guard for full AirData telemetry snapshots requiring non-negative metrics
 * and bounded diurnal trend arrays (`<= 24` points).
 *
 * @param val - Unknown parsed JSON value to validate.
 * @returns True if `val` conforms to `AirData`.
 */
export function isValidAirData(val: unknown): val is AirData {
  if (!isPlainRecord(val)) return false;
  const numericFields: readonly (keyof AirData)[] = ["aqi", "pm25", "pm10", "no2", "so2", "o3", "co"];
  if (numericFields.some((field) => !isNonNegativeNumber(val[field]))) return false;
  if (typeof val.updatedAt !== "string") return false;
  if (!Array.isArray(val.trend) || val.trend.length > MAX_TREND_POINTS) return false;
  return val.trend.every(isValidTrendPoint);
}
