/**
 * Deterministic offline Atmospheric Engine & intent classifier for GenUI widgets.
 */

import {
  DEFAULT_SOCIETY_FALLBACK,
  MAX_CITY_NAME_LEN,
  MAX_SOCIETY_NAME_LENGTH,
  SAFE_WALK_MAX_AQI
} from "../constants/scientific";
import type { WidgetType } from "../types/ai";
import type { LifestyleProfile, PersonalMetrics, RoomAchStats, RwaMetrics } from "../types/household";
import type { AQIBand, AirData, City, HourlyTrendPoint } from "../types/telemetry";
import { sanitizeText } from "../utils/security";
import { MAX_CHAT_INPUT_LENGTH } from "./geminiClient";

export { buildLocalActionPlan, type ActionPlanParams } from "./localActionPlan";

const WIDGET_INTENT_RULES: readonly { widget: WidgetType; keywords: readonly string[] }[] = [
  { widget: "pediatric", keywords: ["child", "kid", "pediatric", "school"] },
  { widget: "purifier", keywords: ["purifier", "diy", "tco", "cost", "filter"] },
  { widget: "diurnal", keywords: ["window", "ventilat", "inversion", "time"] },
  { widget: "asthma", keywords: ["asthma", "breath", "wheez", "senior"] },
  { widget: "rwa", keywords: ["society", "rwa", "guard", "community"] }
];

const COMMUTE_N95_EFFICIENCY = 0.85;
const OUTDOOR_WALK_EXTRA_MG = 0.8;
const DIY_AQI_DROP_ESTIMATE = 180;
const MIN_DIY_BEDROOM_AQI = 24;
const CO2_METRO_BONUS = 38;

/**
 * Determine which GenUI interactive widget matches a user prompt.
 *
 * @param userMsg - User chat prompt text.
 * @returns Matching `WidgetType` identifier or `null` when no widget keyword matches.
 */
export function detectGenWidgetIntent(userMsg: string): WidgetType | null {
  const lower = sanitizeText(userMsg, MAX_CHAT_INPUT_LENGTH).toLowerCase();
  const match = WIDGET_INTENT_RULES.find((rule) => rule.keywords.some((kw) => lower.includes(kw)));
  return match ? match.widget : null;
}

/** Inputs required by the deterministic offline atmospheric response engine. */
export interface OfflineReplyParams {
  /** Raw user prompt text. */
  readonly userMsg: string;
  /** Active monitoring city profile. */
  readonly city: City;
  /** Active ambient or simulated air quality telemetry. */
  readonly effectiveAirData: AirData;
  /** Resolved US-EPA AQI and CAQM GRAP band metadata. */
  readonly aqiCategory: AQIBand;
  /** Computed personal and household exposure metrics. */
  readonly metrics: PersonalMetrics;
  /** Household vulnerability, transit, and cooking profile. */
  readonly lifestyle: LifestyleProfile;
  /** Identifiers of adopted personal and RWA eco-swaps. */
  readonly adoptedSwaps: readonly string[];
  /** Formatted diurnal safest ventilation window label. */
  readonly safestWindowLabel: string;
  /** Diurnal trend point with the lowest AQI. */
  readonly safestPoint: HourlyTrendPoint;
  /** Diurnal trend point with the highest AQI. */
  readonly peakPoint: HourlyTrendPoint;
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

function buildTopicReply(lower: string, p: OfflineReplyParams, safeCity: string, safeSociety: string): string | null {
  if (lower.includes("routine") || lower.includes("schedule") || lower.includes("day")) {
    const commuteLabel = p.adoptedSwaps.includes("commute_metro") ? "Metro/EV" : "N95-protected transit";
    return `For ${safeCity} today (${p.aqiCategory.status}), lock down 6–9 AM (${p.peakPoint.aqi} peak AQI), travel ${p.lifestyle.commuteKm} km via ${commuteLabel}, open windows strictly during ${p.safestWindowLabel} (${p.safestPoint.aqi} AQI), and pre-draft your kitchen chimney before evening tadka. This sequence cuts daily exposure by ${p.metrics.exposureDropPct}% and eliminates indoor PAH spikes.`;
  }
  if (lower.includes("mask")) {
    const cigAvoided = (p.metrics.outdoorCigarettes * COMMUTE_N95_EFFICIENCY).toFixed(1);
    return `At ${p.effectiveAirData.pm25} µg/m³ PM2.5 in ${safeCity}, cloth and surgical masks block under 10% of fine smog. Use a tight-seal N95/FFP2 respirator with head-loops during ${p.metrics.commuteObj.label} transit — reducing inhaled particulate dose by ~85% (${cigAvoided} cigarettes avoided on your commute).`;
  }
  if (lower.includes("walk") || lower.includes("run") || lower.includes("exercise")) {
    return p.effectiveAirData.aqi > SAFE_WALK_MAX_AQI
      ? `Skip outdoor morning walks in ${safeCity} (${p.effectiveAirData.aqi} AQI): running outdoors increases breathing volume 5–8x, pulling ${p.effectiveAirData.pm25} µg/m³ deep into alveoli. Walk indoors or wait until ${p.safestWindowLabel} (${p.safestPoint.aqi} AQI) to avoid ~${(p.metrics.pm25AvoidedMg + OUTDOOR_WALK_EXTRA_MG).toFixed(1)} mg of extra lung deposition.`
      : `Light outdoor strolls are acceptable in ${safeCity}, preferably around ${p.safestWindowLabel} when solar convection drops AQI to ${p.safestPoint.aqi}.`;
  }
  if (lower.includes("filter") || lower.includes("purifier") || lower.includes("diy")) {
    const projectedBedroom = Math.max(MIN_DIY_BEDROOM_AQI, p.metrics.unshieldedIndoorAQI - DIY_AQI_DROP_ESTIMATE);
    return `A ₹1,800 DIY Box-Fan + HEPA H13 filter delivers ~280 m³/hr clean air (${p.roomAchStats.ach} ACH in a ${p.roomSqFt} sq ft room) at 1/5th the 3-year cost of commercial purifiers. Combined with ₹99 door-gap foam tape, it drops your ${p.metrics.homeObj.label} indoor AQI from ~${p.metrics.unshieldedIndoorAQI} to ~${projectedBedroom}.`;
  }
  if (lower.includes("school") || lower.includes("child") || lower.includes("kid")) {
    return `Children breathe 50% more air per kg of body weight than adults. In ${safeCity} (${p.effectiveAirData.aqi} AQI), ensure a child-sized N95 for the bus queue, ask the school to hold assembly indoors, and run wet mopping + HEPA in their bedroom to prevent ~${p.metrics.pm25AvoidedMg} mg/day lung load.`;
  }
  if (lower.includes("society") || lower.includes("rwa") || lower.includes("guard") || lower.includes("community")) {
    return `Mobilizing ${p.flatCount} flats in ${safeSociety} to provide ₹899 electric heaters to ${p.rwaMetrics.gates} guard booths + banning dry jhadu prevents ${p.rwaMetrics.totalPmSavedKgMonth} kg of PM2.5 emissions/month and saves ${p.rwaMetrics.co2SavedKgMonth} kg CO₂ — protecting ground-floor balconies immediately.`;
  }
  if (lower.includes("cook") || lower.includes("incense") || lower.includes("swap") || lower.includes("sustain")) {
    return `Swapping high-heat open tadka & daily agarbatti for pre-drafted chimney + LED/ghee diyas eliminates up to 92% of indoor PAHs and ~70 AQI of indoor smoke spikes. Pair with Metro/carpooling for ${p.lifestyle.commuteKm} km/day to save ${p.metrics.totalCo2SavedMonth + CO2_METRO_BONUS} kg CO₂/month.`;
  }
  return null;
}

/**
 * Generate a tailored offline Atmospheric Engine answer when no API key is set or live AI fails.
 *
 * @param p - User prompt, active city telemetry, household metrics, and RWA context.
 * @returns Deterministic, quantitative plain-text advisory response.
 */
export function buildOfflineAtmosphericReply(p: OfflineReplyParams): string {
  const lower = sanitizeText(p.userMsg, MAX_CHAT_INPUT_LENGTH).toLowerCase();
  const safeCity = sanitizeText(p.city.name, MAX_CITY_NAME_LEN) || "Your City";
  const safeSociety = sanitizeText(p.societyName, MAX_SOCIETY_NAME_LENGTH) || DEFAULT_SOCIETY_FALLBACK;
  const topicReply = buildTopicReply(lower, p, safeCity, safeSociety);
  if (topicReply) return topicReply;

  return `In ${safeCity} (AQI ${p.effectiveAirData.aqi}, ${p.aqiCategory.grap}), your ${p.metrics.commuteObj.label} commute and ${p.metrics.homeObj.label} home yield ${p.metrics.protectedIndoorAQI} indoor AQI. Keeping bedrooms sealed and venting only during ${p.safestWindowLabel} cuts family PM2.5 inhalation by ${p.metrics.exposureDropPct}% (${p.metrics.familyPm25AvoidedMgDay} mg/family/day avoided, equal to ${p.metrics.cigarettesAvoided} fewer cigarettes/person).`;
}
