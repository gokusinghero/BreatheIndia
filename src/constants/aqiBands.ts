/**
 * US-EPA AQI breakpoints (from Open-Meteo `us_aqi`) mapped to equivalent CAQM Indian NAQI /
 * GRAP advisory tiers and WCAG-AA verified dark-theme classes.
 * Note: US-EPA AQI numeric breakpoints differ from CPCB NAQI sub-indices, so `grap` labels
 * explicitly indicate CAQM GRAP advisory tier equivalents.
 */

import type { AQIBand, ClassifiedTrendSlot, HourlyTrendPoint } from "../types/telemetry";
import { SCIENTIFIC_CONSTANTS } from "./scientific";

const MAX_DISPLAY_TREND_SLOTS = 6;

const SEVERE_BAND: AQIBand = Object.freeze({
  max: Infinity,
  status: "Severe / Hazardous",
  grap: "CAQM GRAP Stage IV Emergency eq.",
  mask: "Strict sealed N95/N99 + wraparound glasses outdoors.",
  exercise: "ZERO outdoor exertion. Keep children & seniors indoors.",
  windows: "Full thermal seal + continuous HEPA / DIY Box-Fan.",
  walkVerdict: "Strict Indoor",
  schoolVerdict: "Online / Indoors",
  windowsVerdict: "Tight Lockdown",
  verdictPillClass: "bg-rose-950/70 border-rose-500/40 text-rose-200",
  textColor: "text-rose-300",
  badgeClass: "bg-rose-950/70 border-rose-500/40 text-rose-200",
  barColor: "bg-rose-500"
});

/** Ordered US-EPA AQI bands paired with CAQM GRAP equivalent guidance. */
export const AQI_BANDS: readonly AQIBand[] = Object.freeze([
  {
    max: 50,
    status: "Good",
    grap: "Clean Baseline (CAQM Good eq.)",
    mask: "No mask needed outdoors.",
    exercise: "Safe for outdoor runs & parks.",
    windows: "Keep windows open for fresh ventilation.",
    walkVerdict: "Safe Outside",
    schoolVerdict: "Normal Sports",
    windowsVerdict: "Open Anytime",
    verdictPillClass: "bg-teal-950/70 border-teal-500/40 text-teal-200",
    textColor: "text-teal-300",
    badgeClass: "bg-teal-950/70 border-teal-500/40 text-teal-200",
    barColor: "bg-teal-500"
  },
  {
    max: 100,
    status: "Moderate",
    grap: "Pre-GRAP Caution (CAQM Moderate eq.)",
    mask: "Surgical / N95 for asthma & allergy prone.",
    exercise: "Prefer late morning / afternoon walks.",
    windows: "Ventilate 10 AM – 4 PM when sun disperses fog.",
    walkVerdict: "Afternoon Walk",
    schoolVerdict: "Normal Activity",
    windowsVerdict: "Midday Only",
    verdictPillClass: "bg-amber-950/70 border-amber-500/40 text-amber-200",
    textColor: "text-amber-300",
    badgeClass: "bg-amber-950/70 border-amber-500/40 text-amber-200",
    barColor: "bg-amber-500"
  },
  {
    max: 200,
    status: "Poor (Sensitive)",
    grap: "CAQM GRAP Stage I eq.",
    mask: "N95 recommended along busy traffic roads.",
    exercise: "Avoid vigorous running near rush-hour roads.",
    windows: "Keep windows shut morning/evening; vent 12–3 PM.",
    walkVerdict: "1–3 PM Light Only",
    schoolVerdict: "Limit Endurance",
    windowsVerdict: "Vent 1–3 PM",
    verdictPillClass: "bg-orange-950/70 border-orange-500/40 text-orange-200",
    textColor: "text-orange-300",
    badgeClass: "bg-orange-950/70 border-orange-500/40 text-orange-200",
    barColor: "bg-orange-500"
  },
  {
    max: 300,
    status: "Very Unhealthy",
    grap: "CAQM GRAP Stage II–III eq.",
    mask: "Mandatory fitted N95 / FFP2 for all outdoor trips.",
    exercise: "Move morning workouts & jogging strictly indoors.",
    windows: "Seal door/window gaps; brief 1–3 PM flush only.",
    walkVerdict: "Move Indoors",
    schoolVerdict: "Indoor Assembly",
    windowsVerdict: "Seal Gaps + HEPA",
    verdictPillClass: "bg-red-950/70 border-red-500/40 text-red-200",
    textColor: "text-red-300",
    badgeClass: "bg-red-950/70 border-red-500/40 text-red-200",
    barColor: "bg-red-500"
  },
  SEVERE_BAND
]);

/**
 * Look up AQI category metadata and CAQM GRAP equivalent verdicts for a US-AQI score.
 *
 * @param aqi - Raw US-EPA AQI numeric reading.
 * @returns Matching AQI band metadata and advisory classes.
 */
export function getAQICategory(aqi: number): AQIBand {
  const safeAqi = Number.isFinite(aqi) ? Math.max(0, aqi) : 0;
  return AQI_BANDS.find((band) => safeAqi <= band.max) ?? SEVERE_BAND;
}

/**
 * Compute Berkeley Earth cigarette equivalence from PM2.5 concentration (µg/m³).
 *
 * @param pm25 - Ambient or indoor PM2.5 concentration in µg/m³.
 * @returns Equivalent cigarettes per day rounded to one decimal place.
 */
export function pm25ToCigarettes(pm25: number): number {
  const safePm = Number.isFinite(pm25) ? Math.max(0, pm25) : 0;
  return +(safePm / SCIENTIFIC_CONSTANTS.BERKELEY_EARTH_UG_PER_CIG).toFixed(1);
}

/**
 * Classify diurnal trend slots uniformly across dashboard and routine views,
 * ensuring safest and peak flags stay disabled when peak AQI equals safest AQI.
 *
 * @param trend - Ordered array of hourly diurnal trend samples.
 * @param safestPoint - Sample representing the lowest AQI ventilation window.
 * @param peakPoint - Sample representing the highest AQI smog window.
 * @returns Up to six classified trend slots with `isSafe` and `isPeak` flags.
 */
export function classifyTrendSlots(
  trend: readonly HourlyTrendPoint[],
  safestPoint: HourlyTrendPoint,
  peakPoint: HourlyTrendPoint
): readonly ClassifiedTrendSlot[] {
  const hasSpread = peakPoint.aqi > safestPoint.aqi;
  return trend.slice(0, MAX_DISPLAY_TREND_SLOTS).map((point) => {
    const isSafe = hasSpread && point.time === safestPoint.time;
    const isPeak = hasSpread && point.time === peakPoint.time && !isSafe;
    return { point, isSafe, isPeak };
  });
}
