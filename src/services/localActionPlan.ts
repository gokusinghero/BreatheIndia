/**
 * Deterministic local 4-pillar custom action plan synthesizer.
 */

import {
  DEFAULT_SOCIETY_FALLBACK,
  MAX_CITY_NAME_LEN,
  MAX_SOCIETY_NAME_LENGTH
} from "../constants/scientific";
import type { CustomActionPlan } from "../types/ai";
import type { LifestyleProfile, PersonalMetrics, RoomAchStats, RoutineBlock } from "../types/household";
import type { AQIBand, AirData, City } from "../types/telemetry";
import { sanitizeText } from "../utils/security";

/** Inputs required for deterministic 4-pillar custom action plan synthesis. */
export interface ActionPlanParams {
  /** Active monitoring city profile. */
  readonly city: City;
  /** Active ambient or simulated air quality telemetry. */
  readonly effectiveAirData: AirData;
  /** Resolved US-EPA AQI and CAQM GRAP band metadata. */
  readonly aqiCategory: AQIBand;
  /** Household vulnerability, transit, and cooking profile. */
  readonly lifestyle: LifestyleProfile;
  /** Synchronized 5-step daily routine blocks. */
  readonly routineBlocks: readonly RoutineBlock[];
  /** Formatted diurnal safest ventilation window label. */
  readonly safestWindowLabel: string;
  /** Configured bedroom floor area in square feet. */
  readonly roomSqFt: number;
  /** Computed DIY purifier ACH and cycle statistics. */
  readonly roomAchStats: RoomAchStats;
  /** Computed personal and household exposure metrics. */
  readonly metrics: PersonalMetrics;
  /** User-entered residential society name. */
  readonly societyName: string;
}

/**
 * Build deterministic structured 4-pillar custom action plan locally.
 *
 * @param params - Household, telemetry, routine, and metrics inputs.
 * @returns Structured `CustomActionPlan` attributed to the local engine.
 */
export function buildLocalActionPlan(params: ActionPlanParams): CustomActionPlan {
  const safeCity = sanitizeText(params.city.name, MAX_CITY_NAME_LEN) || "Your City";
  const safeSociety = sanitizeText(params.societyName, MAX_SOCIETY_NAME_LENGTH) || DEFAULT_SOCIETY_FALLBACK;
  const morningBlock = params.routineBlocks[0];
  const morningSummary = morningBlock ? `${morningBlock.time}: ${morningBlock.action}` : "Morning Lockdown";
  const swapAction =
    params.lifestyle.commuteMode === "two_wheeler" || params.lifestyle.commuteMode === "auto_bus"
      ? `Shift ${params.lifestyle.commuteKm} km transit to Metro/carpool`
      : "Keep cabin recirculation ON";

  return {
    headline: `${safeCity} Action Plan (${params.effectiveAirData.aqi} AQI • ${params.lifestyle.familySize}-Member Household)`,
    routine: `${morningSummary} | ${params.safestWindowLabel}: 20-min cross-ventilation flush`,
    indoorHack: `Apply EVA door tape + damp pocha + run HEPA/DIY Box-Fan in ${params.roomSqFt} sq ft bedroom (${params.roomAchStats.ach} ACH) to drop indoor AQI from ~${params.metrics.unshieldedIndoorAQI} to ~${params.metrics.protectedIndoorAQI}.`,
    ecoSwap: `${swapAction} + pre-drafted kitchen chimney + guard electric heaters at ${safeSociety}.`,
    directImpact: `Avoids ${params.metrics.familyPm25AvoidedMgDay} mg PM2.5/day (${params.metrics.winterFamilyPm25Grams} g/winter) for your family and cuts ${params.metrics.totalCo2SavedMonth} kg CO₂/month.`,
    source: "BreatheSafe India Atmospheric Engine"
  };
}
