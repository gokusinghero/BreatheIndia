/**
 * Personalized lung exposure, Berkeley Earth cigarette equivalence, and DIY purifier ACH metrics.
 */

import { SCIENTIFIC_CONSTANTS } from "../constants/scientific";
import {
  COMMUTE_OPTIONS,
  DEFAULT_COMMUTE_OPTION,
  DEFAULT_HOME_OPTION,
  HOME_OPTIONS
} from "../data/defaults";
import { ECO_SWAPS_DATA } from "../data/swapsAndHacks";
import type {
  IndoorActionsMap,
  LifestyleProfile,
  PersonalMetrics,
  RoomAchStats,
  RoutineCompletedMap
} from "../types/household";
import type { AirData } from "../types/telemetry";
import { clampBoundedNumber, computeDailyExposure, computeIndoorExposure } from "./exposureMath";

function computeVulnerabilityWeight(lifestyle: LifestyleProfile): number {
  const C = SCIENTIFIC_CONSTANTS;
  return +(
    (lifestyle.hasKids ? C.KIDS_VULNERABILITY_WEIGHT : 1) *
    (lifestyle.hasSeniors ? C.SENIORS_VULNERABILITY_WEIGHT : 1) *
    (lifestyle.hasAsthma ? C.ASTHMA_VULNERABILITY_WEIGHT : 1)
  ).toFixed(3);
}

/**
 * Compute personalized exposure, cigarette equivalence, biological PM2.5 dose avoided, and CO2 impact.
 *
 * @param airData - Active ambient or simulated air quality telemetry snapshot.
 * @param lifestyle - Configured household vulnerability, transit, and cooking profile.
 * @param indoorActions - Active indoor mitigation action toggles.
 * @param adoptedSwaps - Identifiers of adopted eco-swaps.
 * @param routineCompleted - Map of completed daily routine block identifiers.
 * @returns Comprehensive household and personal exposure metrics.
 */
export function computePersonalMetrics(
  airData: AirData,
  lifestyle: LifestyleProfile,
  indoorActions: Partial<IndoorActionsMap> = {},
  adoptedSwaps: readonly string[] = [],
  routineCompleted: RoutineCompletedMap = {}
): PersonalMetrics {
  const C = SCIENTIFIC_CONSTANTS;
  const homeObj = HOME_OPTIONS.find((h) => h.id === lifestyle.homeType) ?? DEFAULT_HOME_OPTION;
  const commuteObj = COMMUTE_OPTIONS.find((c) => c.id === lifestyle.commuteMode) ?? DEFAULT_COMMUTE_OPTION;

  const indoor = computeIndoorExposure(airData, lifestyle, homeObj, indoorActions, adoptedSwaps);
  const daily = computeDailyExposure(airData, lifestyle, commuteObj, indoor, adoptedSwaps, routineCompleted);

  const outdoorCigarettes = +(airData.pm25 / C.BERKELEY_EARTH_UG_PER_CIG).toFixed(1);
  const baselineCigarettes = +(daily.baselineDailyPM25 / C.BERKELEY_EARTH_UG_PER_CIG).toFixed(1);
  const protectedCigarettes = +(daily.protectedDailyPM25 / C.BERKELEY_EARTH_UG_PER_CIG).toFixed(1);
  const cigarettesAvoided = Math.max(0, +(baselineCigarettes - protectedCigarettes).toFixed(1));
  const vulnerabilityWeight = computeVulnerabilityWeight(lifestyle);

  const pm25AvoidedMg = Math.max(
    0,
    +(
      ((daily.baselineDailyPM25 - daily.protectedDailyPM25) * C.ADULT_TIDAL_VOLUME_M3_DAY * vulnerabilityWeight) /
      C.UG_TO_MG
    ).toFixed(2)
  );
  const familyCount = clampBoundedNumber(lifestyle.familySize, C.DEFAULT_FAMILY_SIZE, C.MIN_FAMILY_SIZE, C.MAX_FAMILY_SIZE);
  const familyPm25AvoidedMgDay = +(pm25AvoidedMg * familyCount).toFixed(1);
  const winterFamilyPm25Grams = +((familyPm25AvoidedMgDay * C.WINTER_SMOG_DAYS) / C.MG_TO_G).toFixed(1);

  const activeSwaps = ECO_SWAPS_DATA.filter((s) => adoptedSwaps.includes(s.id));
  const totalCo2SavedMonth = activeSwaps.reduce(
    (acc, s) =>
      acc + (s.id === "commute_metro" ? Math.round((daily.commuteKm / C.REFERENCE_COMMUTE_KM) * s.co2SavedKgMonth) : s.co2SavedKgMonth),
    0
  );
  const totalSwapPmDrop = activeSwaps.reduce((acc, s) => acc + s.pm25DropUg, 0);
  const exposureDropPct =
    daily.baselineDailyPM25 > 0
      ? Math.max(0, Math.min(C.MAX_EXPOSURE_DROP_PCT, Math.round(((daily.baselineDailyPM25 - daily.protectedDailyPM25) / daily.baselineDailyPM25) * C.PCT_MULTIPLIER)))
      : 0;

  return {
    ...indoor,
    baselineDailyPM25: daily.baselineDailyPM25,
    protectedDailyPM25: daily.protectedDailyPM25,
    outdoorCigarettes,
    baselineCigarettes,
    protectedCigarettes,
    cigarettesAvoided,
    vulnerabilityWeight,
    pm25AvoidedMg,
    familyPm25AvoidedMgDay,
    winterFamilyPm25Grams,
    exposureDropPct,
    totalCo2SavedMonth,
    winterCo2SavedKg: totalCo2SavedMonth * C.WINTER_MONTHS,
    totalSwapPmDrop,
    commuteObj,
    homeObj
  };
}

/**
 * Compute bedroom volume, Air Changes Per Hour (ACH), and clean-down cycle time for a DIY H13 box-fan filter.
 *
 * @param roomSqFt - Bedroom floor area in square feet.
 * @returns Computed room volume (m³), ACH rating, and single-pass cycle duration in minutes.
 */
export function computeRoomAchStats(roomSqFt: number): RoomAchStats {
  const C = SCIENTIFIC_CONSTANTS;
  const safeSqFt = clampBoundedNumber(roomSqFt, C.DEFAULT_ROOM_SQFT, C.MIN_ROOM_SQFT, C.MAX_ROOM_SQFT);
  const volumeM3 = Math.max(C.MIN_ROOM_VOLUME_M3, Math.round(safeSqFt * C.SQFT_TO_SQM * C.CEILING_HEIGHT_M));
  const ach = +(C.DIY_HEPA_CADR_M3_HR / volumeM3).toFixed(1);
  const cleanCycleMins = Math.max(C.MIN_CLEAN_CYCLE_MINS, Math.round((volumeM3 / C.DIY_HEPA_CADR_M3_HR) * C.MINUTES_PER_HOUR));
  return { volumeM3, ach, cleanCycleMins };
}
