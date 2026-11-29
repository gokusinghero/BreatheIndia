/**
 * Pure interactive AQI simulator scaling and diurnal trend extreme helpers.
 */

import {
  MAX_AQI_SCALE,
  MAX_POLLUTANT_PM25,
  SEVERE_ALERT_MIN_AQI
} from "../constants/scientific";
import { INITIAL_AIR_DATA } from "../data/defaults";
import type { AirData, HourlyTrendPoint } from "../types/telemetry";

/** Default starting AQI value for the interactive smog simulator. */
export const SIMULATED_DEFAULT_AQI = 320;
const SIM_PM25_RATIO = 0.58;
const SIM_PM10_RATIO = 0.82;
const MIN_SIM_TREND_AQI = 25;

/** Computed peak smog point, safest airing point, and display label for a diurnal trend. */
export interface DiurnalExtremes {
  /** Hourly point with the highest ambient AQI. */
  readonly peakPoint: HourlyTrendPoint;
  /** Hourly point with the lowest ambient AQI. */
  readonly safestPoint: HourlyTrendPoint;
  /** Formatted safest airing window range label. */
  readonly safestWindowLabel: string;
}

/**
 * Scale ambient air quality telemetry and diurnal trend points (AQI & PM2.5 proportionally)
 * to match a user-selected stress-test AQI level.
 *
 * @param airData - Baseline ambient telemetry snapshot.
 * @param simulatedAQI - Target stress-test AQI selected by the user.
 * @returns Scaled `AirData` snapshot marked as `"Simulated Mode"`.
 */
export function computeSimulatedAirData(airData: AirData, simulatedAQI: number): AirData {
  const rawSim = Number(simulatedAQI);
  const clampedSim = Math.max(
    0,
    Math.min(MAX_AQI_SCALE, Number.isFinite(rawSim) ? Math.round(rawSim) : SIMULATED_DEFAULT_AQI)
  );
  const baseAqi = Number.isFinite(airData.aqi) && airData.aqi > 0 ? airData.aqi : SEVERE_ALERT_MIN_AQI;
  const scale = clampedSim / Math.max(1, baseAqi);

  return {
    ...airData,
    aqi: clampedSim,
    pm25: Math.round(clampedSim * SIM_PM25_RATIO),
    pm10: Math.round(clampedSim * SIM_PM10_RATIO),
    updatedAt: "Simulated Mode",
    trend: airData.trend.map((pt) => ({
      ...pt,
      aqi: clampedSim === 0 ? 0 : Math.min(MAX_AQI_SCALE, Math.max(MIN_SIM_TREND_AQI, Math.round(pt.aqi * scale))),
      pm25: clampedSim === 0 ? 0 : Math.min(MAX_POLLUTANT_PM25, Math.max(0, Math.round(pt.pm25 * scale)))
    }))
  };
}

/**
 * Identify the peak smog slot, safest ventilation slot, and formatted window label from hourly trend data.
 *
 * @param trend - Diurnal hourly trend points.
 * @returns Peak smog sample, safest ventilation sample, and formatted window label.
 */
export function computeDiurnalExtremes(trend: readonly HourlyTrendPoint[]): DiurnalExtremes {
  const trendPoints = trend.length > 0 ? trend : INITIAL_AIR_DATA.trend;
  const first = trendPoints[0] ?? { time: "6 AM", aqi: 310, pm25: 190 };
  const peakPoint = trendPoints.reduce((max, pt) => (pt.aqi > max.aqi ? pt : max), first);
  const safestPoint = trendPoints.reduce((min, pt) => (pt.aqi < min.aqi ? pt : min), first);

  return {
    peakPoint,
    safestPoint,
    safestWindowLabel: `${safestPoint.time} – +2 hrs`
  };
}
