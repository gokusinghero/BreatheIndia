/**
 * Baseline telemetry fallback, default household/RWA preferences, commute/home lookup tables,
 * and canonical routine block identifiers.
 */

import type { AirData } from "../types/telemetry";
import type {
  CommuteOption,
  HomeOption,
  IndoorActionsMap,
  LifestyleProfile,
  RoutineCompletedMap,
  RwaPledgesMap
} from "../types/household";

/** Baseline winter Delhi NCR atmospheric snapshot used prior to live Open-Meteo sync. */
export const INITIAL_AIR_DATA: AirData = Object.freeze({
  aqi: 285,
  pm25: 165,
  pm10: 220,
  no2: 48,
  so2: 18,
  o3: 38,
  co: 520,
  updatedAt: "Baseline",
  trend: Object.freeze([
    { time: "6 AM", aqi: 310, pm25: 190 },
    { time: "9 AM", aqi: 260, pm25: 150 },
    { time: "12 PM", aqi: 165, pm25: 90 },
    { time: "3 PM", aqi: 140, pm25: 75 },
    { time: "6 PM", aqi: 210, pm25: 125 },
    { time: "9 PM", aqi: 275, pm25: 160 }
  ])
});

/** Default household vulnerability, commute, and kitchen emission profile. */
export const DEFAULT_LIFESTYLE: LifestyleProfile = Object.freeze({
  hasKids: true,
  hasSeniors: false,
  hasAsthma: false,
  familySize: 4,
  commuteKm: 12,
  commuteMode: "auto_bus",
  homeType: "ground_roadside",
  cookingStyle: "gas_tadka",
  burnsIncense: true
});

/** Default active indoor protection toggles for newly initialized profiles. */
export const DEFAULT_INDOOR_ACTIONS: IndoorActionsMap = Object.freeze({
  doorTape: true,
  wetMop: true,
  hepaFilter: false,
  kitchenExhaust: true,
  zeroSmokePrayer: false,
  plantCarbon: false
});

/** Default adopted personal/community eco-swap identifiers. */
export const DEFAULT_ADOPTED_SWAPS: readonly string[] = Object.freeze(["wet_pocha", "cooking_induction"]);

/** Canonical identifiers for the five diurnal defense routine blocks. */
export const ROUTINE_BLOCK_IDS: readonly string[] = Object.freeze([
  "morning_lockdown",
  "commute_defense",
  "solar_ventilation",
  "evening_cooking",
  "night_recovery"
]);

/** Default checked state for daily routine blocks. */
export const DEFAULT_ROUTINE_COMPLETED: RoutineCompletedMap = Object.freeze({
  morning_lockdown: true,
  solar_ventilation: true
});

/** Default Resident Welfare Association (RWA) community pledge state. */
export const DEFAULT_RWA_PLEDGES: RwaPledgesMap = Object.freeze({
  guardHeaters: true,
  dampMopping: true,
  noLeafBurning: true,
  noIdling: false
});

/** Default fallback commute option when a profile commute mode cannot be matched. */
export const DEFAULT_COMMUTE_OPTION: CommuteOption = Object.freeze({
  id: "auto_bus",
  label: "Auto / School Bus",
  mult: 1.25,
  note: "Semi-open cabin exposed to road dust"
});

/** Supported daily commute modes with exposure multipliers and guidance notes. */
export const COMMUTE_OPTIONS: readonly CommuteOption[] = Object.freeze([
  { id: "two_wheeler", label: "2-Wheeler / Walk", mult: 1.45, note: "Highest direct tailpipe plume inhalation" },
  DEFAULT_COMMUTE_OPTION,
  { id: "metro_car", label: "Metro / AC Car", mult: 0.78, note: "Filtered cabin reduces particulate dose" },
  { id: "wfh", label: "Work From Home", mult: 0.58, note: "Minimal outdoor transit exposure" }
]);

/** Default fallback home option when a profile home category cannot be matched. */
export const DEFAULT_HOME_OPTION: HomeOption = Object.freeze({
  id: "ground_roadside",
  label: "Low-Floor / Roadside",
  infiltration: 0.78
});

/** Supported home elevation/sealing classes with outdoor infiltration coefficients. */
export const HOME_OPTIONS: readonly HomeOption[] = Object.freeze([
  DEFAULT_HOME_OPTION,
  { id: "independent", label: "Independent House", infiltration: 0.72 },
  { id: "high_rise", label: "High-Rise (6th+)", infiltration: 0.62 }
]);
