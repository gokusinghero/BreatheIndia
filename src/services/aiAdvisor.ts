/**
 * High-level GenAI context formatting and custom action plan orchestrator.
 */

import {
  DEFAULT_SOCIETY_FALLBACK,
  MAX_CITY_META_LEN,
  MAX_CITY_NAME_LEN,
  MAX_SOCIETY_NAME_LENGTH
} from "../constants/scientific";
import type { CustomActionPlan } from "../types/ai";
import type { LifestyleProfile, PersonalMetrics, RoomAchStats, RwaMetrics } from "../types/household";
import type { AQIBand, AirData, City, LocationProfile } from "../types/telemetry";
import { sanitizeErrorMessage, sanitizeText } from "../utils/security";
import {
  ACTION_PLAN_SYSTEM_INSTRUCTION,
  buildPlanContextSummary,
  parseActionPlanResponse
} from "./aiPlanParser";
import { callGeminiModels, type GeminiCallOptions } from "./geminiClient";
import { buildLocalActionPlan, type ActionPlanParams } from "./offlineAdvisor";

/** Input parameters used to build a concise household telemetry context prompt for Gemini. */
export interface ContextSummaryParams {
  /** Active monitoring city profile. */
  readonly city: City;
  /** Inferred regional smog drivers and local mitigation tip. */
  readonly locationProfile: LocationProfile;
  /** Active ambient or simulated air quality telemetry. */
  readonly effectiveAirData: AirData;
  /** Resolved US-EPA AQI and CAQM GRAP band metadata. */
  readonly aqiCategory: AQIBand;
  /** Computed personal and family exposure metrics. */
  readonly metrics: PersonalMetrics;
  /** Formatted diurnal safest ventilation window label. */
  readonly safestWindowLabel: string;
  /** Configured household vulnerability, transit, and cooking profile. */
  readonly lifestyle: LifestyleProfile;
  /** Comma-separated active indoor protection titles. */
  readonly activeHackNames: string;
  /** Comma-separated adopted eco-swap categories. */
  readonly activeSwapNames: string;
  /** Configured bedroom floor area in square feet. */
  readonly roomSqFt: number;
  /** Computed DIY purifier ACH and cycle statistics. */
  readonly roomAchStats: RoomAchStats;
  /** User-entered residential society name. */
  readonly societyName: string;
  /** Participating apartment flat count in the society. */
  readonly flatCount: number;
  /** Computed society-wide RWA pollution prevention metrics. */
  readonly rwaMetrics: RwaMetrics;
}

/**
 * Format sanitized household and atmospheric context summary for Gemini API prompts.
 *
 * @param p - Telemetry, household profile, metrics, and RWA summary inputs.
 * @returns Single-paragraph sanitized prompt context string.
 */
export function buildAiContextSummary(p: ContextSummaryParams): string {
  const safeCity = sanitizeText(p.city.name, MAX_CITY_NAME_LEN) || "Your City";
  const safeDrivers = sanitizeText(p.locationProfile.smogDrivers, MAX_CITY_META_LEN) || "Urban smog";
  const safeSociety = sanitizeText(p.societyName, MAX_SOCIETY_NAME_LENGTH) || DEFAULT_SOCIETY_FALLBACK;
  return (
    `City: ${safeCity} (${safeDrivers}). ` +
    `AQI: ${p.effectiveAirData.aqi} (${p.aqiCategory.status}, ${p.aqiCategory.grap}), ` +
    `PM2.5: ${p.effectiveAirData.pm25} µg/m³ (${p.metrics.outdoorCigarettes} cigarettes eq/day). ` +
    `Safest Window: ${p.safestWindowLabel}. ` +
    `Family Size: ${p.lifestyle.familySize}, Kids=${p.lifestyle.hasKids}, Seniors=${p.lifestyle.hasSeniors}, Asthma=${p.lifestyle.hasAsthma}, ` +
    `Commute=${p.metrics.commuteObj.label} (${p.lifestyle.commuteKm} km/day), Home=${p.metrics.homeObj.label}, ` +
    `Cooking=${p.lifestyle.cookingStyle}, Incense=${p.lifestyle.burnsIncense}. ` +
    `Active Indoor Hacks: ${p.activeHackNames}. Adopted Eco Swaps: ${p.activeSwapNames}. ` +
    `Room: ${p.roomSqFt} sq ft (${p.roomAchStats.ach} ACH). Protected Indoor AQI: ${p.metrics.protectedIndoorAQI} ` +
    `(saving ${p.metrics.familyPm25AvoidedMgDay} mg PM2.5/family/day, ${p.metrics.exposureDropPct}% exposure, ${p.metrics.totalCo2SavedMonth} kg CO₂/mo). ` +
    `RWA: ${safeSociety} (${p.flatCount} flats, ${p.rwaMetrics.totalPmSavedKgMonth} kg PM2.5/mo saved).`
  );
}

/**
 * Synthesize custom action plan via Gemini when an API key is active, falling back cleanly to local engine.
 *
 * @param params - Household, telemetry, routine, and metrics inputs.
 * @param apiKey - Optional session-only Gemini API key.
 * @param options - Optional Gemini transport overrides and fallback notification callback.
 * @returns Structured 4-pillar `CustomActionPlan`.
 */
export async function synthesizeCustomActionPlan(
  params: ActionPlanParams,
  apiKey: string,
  options: GeminiCallOptions & { onFallback?: (msg: string) => void } = {}
): Promise<CustomActionPlan> {
  const localPlan = buildLocalActionPlan(params);
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return localPlan;

  const planContext = buildPlanContextSummary(params);
  try {
    const result = await callGeminiModels(
      trimmedKey,
      planContext,
      "",
      "Return ONLY raw JSON (no markdown) with keys: headline, routine, indoorHack, ecoSwap, directImpact.",
      { ...options, systemInstruction: options.systemInstruction ?? ACTION_PLAN_SYSTEM_INSTRUCTION, responseMimeType: "application/json" }
    );
    if (!result.text) {
      if (!result.aborted) {
        options.onFallback?.(
          result.rateLimited ? "AI rate limit reached; generated offline action plan." : "Live AI synthesis unavailable; generated offline action plan."
        );
      }
      return localPlan;
    }
    const parsedPlan = parseActionPlanResponse(result.text, result.model, localPlan);
    if (parsedPlan) return parsedPlan;
    options.onFallback?.("Live AI returned an incomplete plan; generated offline action plan.");
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    if (import.meta.env.DEV && !isAbort) console.warn("[aiAdvisor] Action plan synthesis failed:", sanitizeErrorMessage(err));
    if (!isAbort) options.onFallback?.("Live AI synthesis failed; generated offline action plan.");
  }
  return localPlan;
}
