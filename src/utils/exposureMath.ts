/**
 * Pure indoor PM2.5 exposure calculation helpers and re-exported daily exposure math.
 */

import { SCIENTIFIC_CONSTANTS } from "../constants/scientific";
import { INDOOR_HACKS_DATA } from "../data/swapsAndHacks";
import type { HomeOption, IndoorActionsMap, LifestyleProfile } from "../types/household";
import type { AirData } from "../types/telemetry";

export {
  clampBoundedNumber,
  computeDailyExposure,
  type DailyExposureResult
} from "./dailyExposureMath";

/** Computed unshielded and protected indoor AQI and PM2.5 snapshot. */
export interface IndoorExposureResult {
  /** Estimated indoor AQI without active indoor protections. */
  readonly unshieldedIndoorAQI: number;
  /** Estimated indoor AQI after indoor hacks and neighborhood relief. */
  readonly protectedIndoorAQI: number;
  /** Estimated unshielded indoor PM2.5 concentration (µg/m³). */
  readonly unshieldedPM25: number;
  /** Estimated protected indoor PM2.5 concentration (µg/m³). */
  readonly protectedPM25: number;
}

function resolveEffectiveIndoor(
  indoorActions: Partial<IndoorActionsMap>,
  adoptedSwaps: readonly string[]
): IndoorActionsMap {
  return {
    doorTape: Boolean(indoorActions.doorTape),
    wetMop: Boolean(indoorActions.wetMop || adoptedSwaps.includes("wet_pocha")),
    hepaFilter: Boolean(indoorActions.hepaFilter),
    kitchenExhaust: Boolean(indoorActions.kitchenExhaust || adoptedSwaps.includes("cooking_induction")),
    zeroSmokePrayer: Boolean(indoorActions.zeroSmokePrayer || adoptedSwaps.includes("ritual_led")),
    plantCarbon: Boolean(indoorActions.plantCarbon)
  };
}

/**
 * Compute unshielded vs. protected indoor AQI and PM2.5 after building infiltration,
 * cooking/incense emissions, indoor hacks, and neighborhood RWA relief.
 *
 * @param airData - Active ambient or simulated air quality telemetry.
 * @param lifestyle - Household lifestyle and indoor emission profile.
 * @param homeObj - Resolved residential infiltration metadata.
 * @param indoorActions - Active indoor mitigation action toggles.
 * @param adoptedSwaps - Identifiers of adopted eco-swaps.
 * @returns Unshielded and protected indoor AQI and PM2.5 concentrations.
 */
export function computeIndoorExposure(
  airData: AirData,
  lifestyle: LifestyleProfile,
  homeObj: HomeOption,
  indoorActions: Partial<IndoorActionsMap>,
  adoptedSwaps: readonly string[]
): IndoorExposureResult {
  const C = SCIENTIFIC_CONSTANTS;
  const cookingPenalty =
    lifestyle.cookingStyle === "gas_tadka" ? C.COOKING_PENALTY_GAS_TADKA : C.COOKING_PENALTY_CLEAN;
  const incensePenalty = lifestyle.burnsIncense ? C.INCENSE_PENALTY_AQI : 0;

  const rawUnshielded = Math.round(airData.aqi * homeObj.infiltration + cookingPenalty + incensePenalty);
  const unshieldedFloor = Math.min(C.GOOD_AQI_FLOOR_CAP, Math.max(0, airData.aqi));
  const unshieldedIndoorAQI = Math.max(unshieldedFloor, rawUnshielded);

  const effectiveIndoor = resolveEffectiveIndoor(indoorActions, adoptedSwaps);
  const scale = Math.min(C.INDOOR_SCALE_MAX, Math.max(C.INDOOR_SCALE_MIN, airData.aqi / C.INDOOR_SCALE_REF_AQI));
  const indoorReduction = INDOOR_HACKS_DATA.reduce(
    (sum, hack) => (effectiveIndoor[hack.key] ? sum + Math.round(hack.aqiDrop * scale) : sum),
    0
  );
  const ambientRelief =
    (adoptedSwaps.includes("guard_heater") ? C.GUARD_HEATER_AMBIENT_RELIEF : 0) +
    (adoptedSwaps.includes("leaf_compost") ? C.LEAF_COMPOST_AMBIENT_RELIEF : 0);

  const protectedFloor = Math.min(
    C.MIN_PROTECTED_INDOOR_AQI,
    Math.max(0, Math.round(unshieldedIndoorAQI * C.PROTECTED_INDOOR_FLOOR_RATIO))
  );
  const protectedIndoorAQI = Math.max(protectedFloor, unshieldedIndoorAQI - indoorReduction - ambientRelief);
  const clampedRatio = Math.max(C.PM_RATIO_MIN, Math.min(C.PM_RATIO_MAX, airData.pm25 / Math.max(1, airData.aqi)));
  return {
    unshieldedIndoorAQI,
    protectedIndoorAQI,
    unshieldedPM25: Math.round(unshieldedIndoorAQI * clampedRatio),
    protectedPM25: Math.round(protectedIndoorAQI * clampedRatio)
  };
}
