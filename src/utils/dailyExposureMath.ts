/**
 * Time-weighted daily PM2.5 exposure calculation helpers across indoor and transit hours.
 */

import { SCIENTIFIC_CONSTANTS } from "../constants/scientific";
import type { CommuteOption, LifestyleProfile, RoutineCompletedMap } from "../types/household";
import type { AirData } from "../types/telemetry";

/** Computed daily time-weighted PM2.5 exposure and normalized commute distance. */
export interface DailyExposureResult {
  /** Effective daily commute distance in km (`0` when working from home). */
  readonly commuteKm: number;
  /** Time-weighted daily baseline PM2.5 exposure (µg/m³). */
  readonly baselineDailyPM25: number;
  /** Time-weighted daily protected PM2.5 exposure (µg/m³). */
  readonly protectedDailyPM25: number;
}

/**
 * Clamp a numeric input to `[min, max]`, substituting `fallback` only when the value is non-finite.
 * Preserves `0` so zero clamps to `min` instead of falling back to defaults.
 *
 * @param value - Untrusted candidate number.
 * @param fallback - Value substituted when `value` is null, empty, or non-finite.
 * @param min - Inclusive minimum clamp bound.
 * @param max - Inclusive maximum clamp bound.
 * @returns Clamped finite number within `[min, max]`.
 */
export function clampBoundedNumber(value: unknown, fallback: number, min: number, max: number): number {
  const num = value === null || value === undefined || value === "" ? NaN : Number(value);
  const finite = Number.isFinite(num) ? num : fallback;
  return Math.max(min, Math.min(max, finite));
}

function computeTransitFactor(isWfh: boolean, commuteKm: number): number {
  const C = SCIENTIFIC_CONSTANTS;
  if (isWfh) return C.TRANSIT_DIST_MIN_FACTOR;
  const scaled = C.TRANSIT_DIST_BASE + (commuteKm / C.REFERENCE_COMMUTE_KM) * C.TRANSIT_DIST_SLOPE;
  return Math.max(C.TRANSIT_DIST_MIN_FACTOR, Math.min(C.TRANSIT_DIST_MAX_FACTOR, scaled));
}

/**
 * Compute time-weighted baseline vs. protected daily PM2.5 exposure across
 * indoor hours, commute distance/mode (forcing 0 km for WFH), and completed routine steps.
 *
 * @param airData - Active ambient or simulated air quality telemetry.
 * @param lifestyle - Household lifestyle and commute profile.
 * @param commuteObj - Resolved commute metadata.
 * @param indoor - Precomputed unshielded and protected indoor PM2.5 concentrations.
 * @param adoptedSwaps - Identifiers of adopted eco-swaps.
 * @param routineCompleted - Map of completed daily routine block IDs.
 * @returns Effective commute distance and daily baseline vs. protected PM2.5 exposure.
 */
export function computeDailyExposure(
  airData: AirData,
  lifestyle: LifestyleProfile,
  commuteObj: CommuteOption,
  indoor: { readonly unshieldedPM25: number; readonly protectedPM25: number },
  adoptedSwaps: readonly string[],
  routineCompleted: RoutineCompletedMap
): DailyExposureResult {
  const C = SCIENTIFIC_CONSTANTS;
  const isWfh = lifestyle.commuteMode === "wfh";
  const commuteKm = isWfh
    ? 0
    : clampBoundedNumber(lifestyle.commuteKm, C.REFERENCE_COMMUTE_KM, C.MIN_COMMUTE_KM, C.MAX_COMMUTE_KM);
  const transitFactor = computeTransitFactor(isWfh, commuteKm);
  const swapSaved = adoptedSwaps.includes("commute_metro") ? C.METRO_SWAP_MULT_REDUCTION : 0;
  const effectiveMult = Math.max(C.MIN_EFFECTIVE_COMMUTE_MULT, commuteObj.mult - swapSaved);

  const baselineDailyPM25 = Math.round(
    indoor.unshieldedPM25 * C.BASELINE_INDOOR_SHARE +
      airData.pm25 * C.BASELINE_TRANSIT_SHARE * commuteObj.mult * transitFactor
  );
  const routineBonus = Object.values(routineCompleted).filter(Boolean).length * C.ROUTINE_BLOCK_PM25_BONUS;
  const protectedFloor = Math.min(
    C.MIN_PROTECTED_DAILY_PM25,
    Math.max(0, Math.round(baselineDailyPM25 * C.PROTECTED_DAILY_FLOOR_RATIO))
  );
  const protectedDailyPM25 = Math.max(
    protectedFloor,
    Math.round(
      indoor.protectedPM25 * C.PROTECTED_INDOOR_SHARE +
        airData.pm25 * C.PROTECTED_TRANSIT_SHARE * effectiveMult * transitFactor -
        routineBonus
    )
  );
  return { commuteKm, baselineDailyPM25, protectedDailyPM25 };
}
