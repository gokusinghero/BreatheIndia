/**
 * Synchronized 5-step daily clean-air defense routine generator.
 */

import { MAX_CITY_NAME_LEN, SCIENTIFIC_CONSTANTS } from "../constants/scientific";
import type { CommuteMode, LifestyleProfile, RoutineBlock } from "../types/household";
import type { AirData, City } from "../types/telemetry";
import { sanitizeText } from "./security";

const COMMUTE_GUIDANCE: Record<CommuteMode, string> = {
  two_wheeler: "High-priority swap: take Metro/carpool today if possible, or wear a sealed N95 + wraparound glasses.",
  auto_bus: "Seat children away from open side curtains; ensure nose-clip N95 seal before boarding.",
  metro_car: "Switch car climate control to Internal Recirculate (never fresh-air intake in traffic).",
  wfh: "Keep work desk near sealed window away from main-road cross-drafts."
};

function getMorningSwap(lifestyle: LifestyleProfile, isSevere: boolean): string {
  if (lifestyle.hasSeniors || lifestyle.hasKids) {
    return "Replace outdoor park walks with 20-minute indoor corridor strolls, pranayama, or mobility stretches.";
  }
  if (isSevere) {
    return "Move running/cardio indoors; deep inhalation above 200 AQI drives fine PM2.5 past nasal cilia.";
  }
  return "Keep outdoor exercise light and avoid main arterial roads before 9:30 AM.";
}

function getCookingGuidance(lifestyle: LifestyleProfile): string {
  if (lifestyle.cookingStyle === "gas_tadka") {
    return "Start kitchen chimney/exhaust 5 mins BEFORE heating oil, keep a lid on tadka, and avoid burning incense.";
  }
  return "Run induction + exhaust hood; swap evening agarbatti/dhoop for an LED or pure ghee diya.";
}

function getHomeSealNote(lifestyle: LifestyleProfile): string {
  if (lifestyle.homeType === "ground_roadside") {
    return "Low-floor priority: press foam weatherstrip along balcony & main door gaps to stop vehicle plume drift.";
  }
  return "Close bedroom doors and run HEPA / DIY box-fan filter on High for 4 air changes/hour.";
}

/**
 * Build 5 time-blocked low-emission daily defense steps synchronized to diurnal inversion.
 *
 * @param city - Active monitoring city profile.
 * @param airData - Active ambient or simulated air quality telemetry.
 * @param lifestyle - Household vulnerability, transit, and indoor emission profile.
 * @param safestWindow - Formatted diurnal safest ventilation window label.
 * @returns Ordered list of five diurnal defense routine blocks.
 */
export function buildDailyRoutineBlocks(
  city: City,
  airData: AirData,
  lifestyle: LifestyleProfile,
  safestWindow: string
): readonly RoutineBlock[] {
  const isSevere = airData.aqi > SCIENTIFIC_CONSTANTS.SEVERE_AQI_THRESHOLD;
  const isModeratePlus = airData.aqi > SCIENTIFIC_CONSTANTS.MODERATE_PLUS_AQI_THRESHOLD;
  const safeCityName = sanitizeText(city.name, MAX_CITY_NAME_LEN) || "your city";

  return [
    {
      id: "morning_lockdown",
      time: "06:00 – 09:00 AM",
      title: "Morning Inversion Lockdown",
      category: "Zero-Exposure Start",
      action: getMorningSwap(lifestyle, isSevere),
      why: `Winter ground cooling in ${safeCityName} traps overnight exhaust within 50m of the street until solar lift.`,
      directImpact: isSevere ? "-45% Morning Lung Dose" : "-25% Peak Inhalation",
      emissionImpact: "Zero cold-start idle trips"
    },
    {
      id: "commute_defense",
      time: "08:30 – 10:30 AM",
      title: "Low-Emission Commute Protocol",
      category: "Tailored Transit",
      action: COMMUTE_GUIDANCE[lifestyle.commuteMode],
      why: "Traffic corridors register 2–3x higher ultrafine black carbon and NO₂ than ambient rooftop monitors.",
      directImpact: lifestyle.commuteMode === "metro_car" ? "-65% Commute PM2.5" : "-55% with N95/Metro",
      emissionImpact: "Cuts street-level NO₂"
    },
    {
      id: "solar_ventilation",
      time: safestWindow,
      title: "Solar Thermal Ventilation Window",
      category: "Smart Airing",
      action: `Open cross-windows for 15–20 minutes ONLY during ${safestWindow} when live AQI dips, then immediately damp-mop floors.`,
      why: "Peak midday sunlight expands the atmospheric boundary layer, dropping ground-level smog by 25–40%.",
      directImpact: "Flushes stale CO₂ safely",
      emissionImpact: "Passive natural airing (0W)"
    },
    {
      id: "evening_cooking",
      time: "06:30 – 08:30 PM",
      title: "Low-Smoke Kitchen & Ritual Routine",
      category: "Indoor Source Control",
      action: getCookingGuidance(lifestyle),
      why: "Unvented frying & incense combustion in sealed winter flats create spikes worse than outdoor traffic.",
      directImpact: "-78% Indoor PM2.5 Spike",
      emissionImpact: "Eliminates indoor PAHs"
    },
    {
      id: "night_recovery",
      time: "09:00 PM – 06:00 AM",
      title: "Night Bedroom Seal & RWA Guard Care",
      category: "8-Hour Lung Recovery",
      action: `${getHomeSealNote(lifestyle)} Confirm society security guards use electric heaters instead of scrap wood fires.`,
      why: "Sleeping in <40 AQI bedroom air gives bronchial cilia 8 uninterrupted hours to clear daytime particulates.",
      directImpact: isModeratePlus ? "-115 AQI Bedroom Drop" : "Clean 8h Recovery",
      emissionImpact: "Stops 2.4 kg PM2.5/gate"
    }
  ];
}
