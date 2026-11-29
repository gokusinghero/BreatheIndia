/**
 * Structured 4-pillar Gemini action plan JSON parser and prompt builder.
 */

import { MAX_CITY_NAME_LEN } from "../constants/scientific";
import type { CustomActionPlan } from "../types/ai";
import { sanitizeObjectDeep, sanitizeText } from "../utils/security";
import { UNTRUSTED_DATA_BOUNDARY_RULE } from "./geminiClient";
import type { ActionPlanParams } from "./offlineAdvisor";

const MAX_HEADLINE_LEN = 180;
const MAX_PLAN_FIELD_LEN = 350;

/** System prompt instructing Gemini to emit raw JSON matching `CustomActionPlan`. */
export const ACTION_PLAN_SYSTEM_INSTRUCTION =
  "You are BreatheSafe India, an atmospheric clean-air planner. " +
  `${UNTRUSTED_DATA_BOUNDARY_RULE} ` +
  "Return ONLY raw JSON (no markdown fences or commentary) matching keys: headline, routine, indoorHack, ecoSwap, directImpact.";

function pickPlanField(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== "string") return fallback;
  return sanitizeText(raw, maxLen) || fallback;
}

/**
 * Format compact sanitized telemetry and lifestyle summary for action-plan generation.
 *
 * @param params - Household, telemetry, and derived metrics inputs.
 * @returns Single-line bounded context summary string.
 */
export function buildPlanContextSummary(params: ActionPlanParams): string {
  const { city, effectiveAirData, aqiCategory, lifestyle, metrics, roomSqFt, roomAchStats } = params;
  const safeCity = sanitizeText(city.name, MAX_CITY_NAME_LEN) || "Your City";
  return (
    `City=${safeCity}, AQI=${effectiveAirData.aqi} (${aqiCategory.grap}), ` +
    `FamilySize=${lifestyle.familySize}, Kids=${lifestyle.hasKids}, Seniors=${lifestyle.hasSeniors}, Asthma=${lifestyle.hasAsthma}, ` +
    `Commute=${metrics.commuteObj.label} (${lifestyle.commuteKm}km), Home=${metrics.homeObj.label}, ` +
    `Room=${roomSqFt}sqft (${roomAchStats.ach} ACH), ProtectedIndoorAQI=${metrics.protectedIndoorAQI}, ` +
    `FamilyPM25Avoided=${metrics.familyPm25AvoidedMgDay}mg/day, CO2Saved=${metrics.totalCo2SavedMonth}kg/mo.`
  );
}

/**
 * Parse and deep-sanitize Gemini JSON output into a `CustomActionPlan`, merging missing fields from `localPlan`.
 *
 * @param rawText - Raw response text returned by Gemini.
 * @param model - Model name that generated the response.
 * @param localPlan - Deterministic local fallback plan supplying defaults for omitted fields.
 * @returns Sanitized `CustomActionPlan` or `null` when required fields are missing.
 */
export function parseActionPlanResponse(
  rawText: string,
  model: string | null,
  localPlan: CustomActionPlan
): CustomActionPlan | null {
  const cleaned = rawText.replace(/```json|```/g, "").trim();
  const parsed = sanitizeObjectDeep(JSON.parse(cleaned)) as Record<string, unknown> | null;
  if (!parsed || typeof parsed.routine !== "string" || typeof parsed.indoorHack !== "string") {
    return null;
  }
  return {
    ...localPlan,
    headline: pickPlanField(parsed.headline, localPlan.headline, MAX_HEADLINE_LEN),
    routine: pickPlanField(parsed.routine, localPlan.routine, MAX_PLAN_FIELD_LEN),
    indoorHack: pickPlanField(parsed.indoorHack, localPlan.indoorHack, MAX_PLAN_FIELD_LEN),
    ecoSwap: pickPlanField(parsed.ecoSwap, localPlan.ecoSwap, MAX_PLAN_FIELD_LEN),
    directImpact: pickPlanField(parsed.directImpact, localPlan.directImpact, MAX_PLAN_FIELD_LEN),
    source: `Gemini (${model}) Live`
  };
}
