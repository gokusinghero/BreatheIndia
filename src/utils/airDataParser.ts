/**
 * Deterministic Open-Meteo Air Quality JSON parsing and hour-label formatting helpers.
 */

import {
  MAX_AQI_SCALE,
  MAX_CO_UG,
  MAX_GAS_UG,
  MAX_POLLUTANT_PM10,
  MAX_POLLUTANT_PM25,
  MAX_TREND_POINTS
} from "../constants/scientific";
import { INITIAL_AIR_DATA } from "../data/defaults";
import type { AirData, HourlyTrendPoint } from "../types/telemetry";
import { sanitizeObjectDeep } from "./security";

const DEFAULT_TREND_AQI = 150;
const DEFAULT_TREND_PM25 = 70;
const FULL_DAY_MIN_LEN = 22;
const SPARSE_STEP_HOURS = 3;
const SAMPLE_HOURS: readonly number[] = [6, 9, 12, 15, 18, 21];

const DEFAULT_CURRENT = Object.freeze({
  aqi: 160,
  pm25: 75,
  pm10: 110,
  no2: 22,
  so2: 12,
  o3: 35,
  co: 400
});

/** Raw Open-Meteo hourly array payload slice. */
export interface OpenMeteoHourlyPayload {
  /** ISO-8601 local timestamp array (`YYYY-MM-DDTHH:MM`). */
  readonly time?: unknown;
  /** Hourly US-EPA AQI numeric array. */
  readonly us_aqi?: unknown;
  /** Hourly PM2.5 numeric array (µg/m³). */
  readonly pm2_5?: unknown;
}

/** Raw Open-Meteo air quality payload shape. */
export interface OpenMeteoAirPayload {
  /** Current pollutant readings map keyed by Open-Meteo parameter names. */
  readonly current?: Record<string, unknown>;
  /** Hourly forecast/diurnal series container. */
  readonly hourly?: OpenMeteoHourlyPayload;
}

function clampMetric(value: unknown, fallback: number, min = 0, max: number = MAX_CO_UG): number {
  const num = value === null || value === undefined ? NaN : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

/**
 * Deterministically format an ISO `"YYYY-MM-DDTHH:MM"` hour component into `"12 AM"` / `"6 AM"` / `"9 PM"`.
 *
 * @param rawTime - Raw timestamp string or unknown value from Open-Meteo.
 * @param fallbackIdx - Array index used when parsing fails.
 * @returns Human-readable 12-hour clock label.
 */
export function parseHourLabel(rawTime: unknown, fallbackIdx: number): string {
  const match = /T(\d{2}):/.exec(String(rawTime));
  if (!match) return `${fallbackIdx}:00`;
  const hour = Number(match[1]);
  if (!Number.isInteger(hour) || hour < 0 || hour >= MAX_TREND_POINTS) return `${fallbackIdx}:00`;
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

/**
 * Extract sampled 24-hour diurnal trend points from Open-Meteo hourly arrays.
 *
 * @param hourly - Optional hourly payload section from Open-Meteo.
 * @returns Non-empty array of bounded `HourlyTrendPoint` entries.
 */
export function buildHourlyTrend(hourly?: OpenMeteoAirPayload["hourly"]): readonly HourlyTrendPoint[] {
  if (!Array.isArray(hourly?.time) || !Array.isArray(hourly?.us_aqi)) {
    return INITIAL_AIR_DATA.trend;
  }
  const timeArr = hourly.time;
  const aqiArr = hourly.us_aqi;
  const pmArr = Array.isArray(hourly.pm2_5) ? hourly.pm2_5 : [];
  const indices =
    timeArr.length >= FULL_DAY_MIN_LEN
      ? SAMPLE_HOURS
      : Array.from(
          { length: Math.ceil(Math.min(MAX_TREND_POINTS, timeArr.length) / SPARSE_STEP_HOURS) },
          (_, k) => k * SPARSE_STEP_HOURS
        );

  const trend = indices
    .map((idx): HourlyTrendPoint | null => {
      if (idx >= timeArr.length) return null;
      return {
        time: parseHourLabel(timeArr[idx], idx),
        aqi: clampMetric(aqiArr[idx], DEFAULT_TREND_AQI, 0, MAX_AQI_SCALE),
        pm25: clampMetric(pmArr[idx], DEFAULT_TREND_PM25, 0, MAX_POLLUTANT_PM25)
      };
    })
    .filter((entry): entry is HourlyTrendPoint => entry !== null);

  return trend.length > 0 ? trend : INITIAL_AIR_DATA.trend;
}

/**
 * Sanitize and normalize raw Open-Meteo JSON response into a bounded `AirData` snapshot.
 *
 * @param data - Untrusted parsed Open-Meteo payload.
 * @returns Normalized `AirData` telemetry snapshot.
 */
export function parseOpenMeteoAirData(data: OpenMeteoAirPayload | null | undefined): AirData {
  const sanitized = sanitizeObjectDeep(data);
  const payload =
    sanitized !== null && typeof sanitized === "object" && !Array.isArray(sanitized)
      ? (sanitized as OpenMeteoAirPayload)
      : null;
  const current =
    payload?.current !== null && typeof payload?.current === "object" && !Array.isArray(payload?.current)
      ? payload.current
      : {};

  return {
    aqi: clampMetric(current.us_aqi, DEFAULT_CURRENT.aqi, 0, MAX_AQI_SCALE),
    pm25: clampMetric(current.pm2_5, DEFAULT_CURRENT.pm25, 0, MAX_POLLUTANT_PM25),
    pm10: clampMetric(current.pm10, DEFAULT_CURRENT.pm10, 0, MAX_POLLUTANT_PM10),
    no2: clampMetric(current.nitrogen_dioxide, DEFAULT_CURRENT.no2, 0, MAX_GAS_UG),
    so2: clampMetric(current.sulphur_dioxide, DEFAULT_CURRENT.so2, 0, MAX_GAS_UG),
    o3: clampMetric(current.ozone, DEFAULT_CURRENT.o3, 0, MAX_GAS_UG),
    co: clampMetric(current.carbon_monoxide, DEFAULT_CURRENT.co, 0, MAX_CO_UG),
    updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    trend: buildHourlyTrend(payload?.hourly)
  };
}
