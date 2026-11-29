/**
 * Personalization, direct health/emission impact, room ACH, daily routine,
 * RWA multiplier, and WhatsApp circular calculations.
 * @module utils/metrics
 */

import {
  COMMUTE_OPTIONS,
  ECO_SWAPS_DATA,
  HOME_OPTIONS,
  INDOOR_HACKS_DATA
} from "../data/lifestyleData.js";

/**
 * Documented physical, physiological, and exposure constants for BreatheSafe India calculations.
 */
export const SCIENTIFIC_CONSTANTS = {
  /** Berkeley Earth equivalence: 22 µg/m³ PM2.5 ≈ 1 cigarette/day */
  BERKELEY_EARTH_UG_PER_CIG: 22,
  /** Average adult resting daily tidal air intake (m³/day) */
  ADULT_TIDAL_VOLUME_M3_DAY: 12,
  /** Typical Indo-Gangetic winter severe-smog season duration (days & months) */
  WINTER_SMOG_DAYS: 120,
  WINTER_MONTHS: 4,
  /** Scrap-wood guard fire emissions prevented per gate per night (kg PM2.5) */
  GUARD_HEATER_PM25_KG_NIGHT: 2.4,
  /** DIY box-fan + HEPA H13 Clean Air Delivery Rate (m³/hr) and bedroom geometry */
  DIY_HEPA_CADR_M3_HR: 280,
  CEILING_HEIGHT_M: 2.74,
  SQFT_TO_SQM: 0.0929,
  /** Indoor source AQI penalties for gas tadka vs induction/chimney and incense burning */
  COOKING_PENALTY_GAS_TADKA: 32,
  COOKING_PENALTY_CLEAN: 8,
  INCENSE_PENALTY_AQI: 38,
  /** Ambient AQI scaling bounds for indoor hack effectiveness */
  INDOOR_SCALE_MIN: 0.35,
  INDOOR_SCALE_MAX: 1.15,
  INDOOR_SCALE_REF_AQI: 260,
  /** Ambient neighborhood AQI relief from RWA swaps */
  GUARD_HEATER_AMBIENT_RELIEF: 8,
  LEAF_COMPOST_AMBIENT_RELIEF: 5,
  /** Floor bounds for good ambient AQI and protected indoor/daily exposure */
  GOOD_AQI_FLOOR_CAP: 15,
  MIN_PROTECTED_INDOOR_AQI: 24,
  MIN_PROTECTED_DAILY_PM25: 12,
  PROTECTED_INDOOR_FLOOR_RATIO: 0.6,
  PROTECTED_DAILY_FLOOR_RATIO: 0.5,
  /** Unit conversion constants */
  UG_TO_MG: 1000,
  MG_TO_G: 1000,
  PCT_MULTIPLIER: 100,
  /** PM2.5-to-AQI conversion bounds */
  PM_RATIO_MIN: 0.45,
  PM_RATIO_MAX: 0.85,
  /** Daily exposure time-weighting shares (indoor vs transit) */
  BASELINE_INDOOR_SHARE: 0.82,
  BASELINE_TRANSIT_SHARE: 0.18,
  PROTECTED_INDOOR_SHARE: 0.85,
  PROTECTED_TRANSIT_SHARE: 0.15,
  METRO_SWAP_MULT_REDUCTION: 0.35,
  MIN_EFFECTIVE_COMMUTE_MULT: 0.5,
  ROUTINE_BLOCK_PM25_BONUS: 3,
  MAX_EXPOSURE_DROP_PCT: 88,
  /** Commute distance normalization constants */
  REFERENCE_COMMUTE_KM: 12,
  MIN_COMMUTE_KM: 2,
  MAX_COMMUTE_KM: 100,
  TRANSIT_DIST_BASE: 0.7,
  TRANSIT_DIST_SLOPE: 0.3,
  TRANSIT_DIST_MIN_FACTOR: 0.6,
  TRANSIT_DIST_MAX_FACTOR: 1.6,
  /** Household vulnerability biological dose weights */
  KIDS_VULNERABILITY_WEIGHT: 1.15,
  SENIORS_VULNERABILITY_WEIGHT: 1.1,
  ASTHMA_VULNERABILITY_WEIGHT: 1.15,
  /** Family size & room dimension clamping bounds */
  MIN_FAMILY_SIZE: 1,
  MAX_FAMILY_SIZE: 20,
  DEFAULT_FAMILY_SIZE: 4,
  MIN_ROOM_SQFT: 60,
  MAX_ROOM_SQFT: 1000,
  DEFAULT_ROOM_SQFT: 150,
  MIN_ROOM_VOLUME_M3: 15,
  MIN_CLEAN_CYCLE_MINS: 8,
  MINUTES_PER_HOUR: 60,
  /** Routine threshold AQI breakpoints */
  SEVERE_AQI_THRESHOLD: 200,
  MODERATE_PLUS_AQI_THRESHOLD: 100
};

/**
 * Compute unshielded vs. protected indoor AQI and PM2.5 after accounting for
 * building infiltration, cooking/incense sources, indoor hacks, and ambient RWA relief.
 * @param {object} airData
 * @param {object} lifestyle
 * @param {object} homeObj
 * @param {object} indoorActions
 * @param {string[]} adoptedSwaps
 * @returns {{ unshieldedIndoorAQI: number, protectedIndoorAQI: number, unshieldedPM25: number, protectedPM25: number }}
 */
function computeIndoorExposure(airData, lifestyle, homeObj, indoorActions, adoptedSwaps) {
  const C = SCIENTIFIC_CONSTANTS;
  const cookingPenalty =
    lifestyle.cookingStyle === "gas_tadka" ? C.COOKING_PENALTY_GAS_TADKA : C.COOKING_PENALTY_CLEAN;
  const incensePenalty = lifestyle.burnsIncense ? C.INCENSE_PENALTY_AQI : 0;

  const rawUnshieldedIndoorAQI = Math.round(
    airData.aqi * homeObj.infiltration + cookingPenalty + incensePenalty
  );
  const unshieldedFloor = Math.min(C.GOOD_AQI_FLOOR_CAP, Math.max(0, airData.aqi));
  const unshieldedIndoorAQI = Math.max(unshieldedFloor, rawUnshieldedIndoorAQI);

  // Sync overlapping indoor hacks & eco swaps without double-counting
  const effectiveIndoorActions = {
    ...indoorActions,
    wetMop: Boolean(indoorActions.wetMop || adoptedSwaps.includes("wet_pocha")),
    kitchenExhaust: Boolean(indoorActions.kitchenExhaust || adoptedSwaps.includes("cooking_induction")),
    zeroSmokePrayer: Boolean(indoorActions.zeroSmokePrayer || adoptedSwaps.includes("ritual_led"))
  };

  const scale = Math.min(
    C.INDOOR_SCALE_MAX,
    Math.max(C.INDOOR_SCALE_MIN, airData.aqi / C.INDOOR_SCALE_REF_AQI)
  );
  const indoorReduction = INDOOR_HACKS_DATA.reduce(
    (sum, hack) => (effectiveIndoorActions[hack.key] ? sum + Math.round(hack.aqiDrop * scale) : sum),
    0
  );

  const neighborhoodAmbientRelief =
    (adoptedSwaps.includes("guard_heater") ? C.GUARD_HEATER_AMBIENT_RELIEF : 0) +
    (adoptedSwaps.includes("leaf_compost") ? C.LEAF_COMPOST_AMBIENT_RELIEF : 0);

  const protectedIndoorFloor = Math.min(
    C.MIN_PROTECTED_INDOOR_AQI,
    Math.max(0, Math.round(unshieldedIndoorAQI * C.PROTECTED_INDOOR_FLOOR_RATIO))
  );
  const protectedIndoorAQI = Math.max(
    protectedIndoorFloor,
    unshieldedIndoorAQI - indoorReduction - neighborhoodAmbientRelief
  );

  const pmRatio = airData.pm25 / Math.max(1, airData.aqi);
  const clampedRatio = Math.max(C.PM_RATIO_MIN, Math.min(C.PM_RATIO_MAX, pmRatio));
  const unshieldedPM25 = Math.round(unshieldedIndoorAQI * clampedRatio);
  const protectedPM25 = Math.round(protectedIndoorAQI * clampedRatio);

  return { unshieldedIndoorAQI, protectedIndoorAQI, unshieldedPM25, protectedPM25 };
}

/**
 * Compute time-weighted baseline vs. protected daily PM2.5 exposure across
 * indoor hours, commute distance/mode, and completed routine blocks.
 * @param {object} airData
 * @param {object} lifestyle
 * @param {object} commuteObj
 * @param {{ unshieldedPM25: number, protectedPM25: number }} indoorExposure
 * @param {string[]} adoptedSwaps
 * @param {object} routineCompleted
 * @returns {{ commuteKm: number, baselineDailyPM25: number, protectedDailyPM25: number }}
 */
function computeDailyExposure(
  airData,
  lifestyle,
  commuteObj,
  indoorExposure,
  adoptedSwaps,
  routineCompleted
) {
  const C = SCIENTIFIC_CONSTANTS;
  const commuteKm = Math.max(
    C.MIN_COMMUTE_KM,
    Math.min(C.MAX_COMMUTE_KM, Number(lifestyle.commuteKm || C.REFERENCE_COMMUTE_KM))
  );
  const transitDistanceFactor = Math.max(
    C.TRANSIT_DIST_MIN_FACTOR,
    Math.min(
      C.TRANSIT_DIST_MAX_FACTOR,
      C.TRANSIT_DIST_BASE + (commuteKm / C.REFERENCE_COMMUTE_KM) * C.TRANSIT_DIST_SLOPE
    )
  );

  const swapCommuteSaved = adoptedSwaps.includes("commute_metro") ? C.METRO_SWAP_MULT_REDUCTION : 0;
  const effectiveCommuteMult = Math.max(
    C.MIN_EFFECTIVE_COMMUTE_MULT,
    commuteObj.mult - swapCommuteSaved
  );
  const baselineDailyPM25 = Math.round(
    indoorExposure.unshieldedPM25 * C.BASELINE_INDOOR_SHARE +
      airData.pm25 * C.BASELINE_TRANSIT_SHARE * commuteObj.mult * transitDistanceFactor
  );
  const routineBonus =
    Object.values(routineCompleted || {}).filter(Boolean).length * C.ROUTINE_BLOCK_PM25_BONUS;
  const protectedDailyFloor = Math.min(
    C.MIN_PROTECTED_DAILY_PM25,
    Math.max(0, Math.round(baselineDailyPM25 * C.PROTECTED_DAILY_FLOOR_RATIO))
  );
  const protectedDailyPM25 = Math.max(
    protectedDailyFloor,
    Math.round(
      indoorExposure.protectedPM25 * C.PROTECTED_INDOOR_SHARE +
        airData.pm25 * C.PROTECTED_TRANSIT_SHARE * effectiveCommuteMult * transitDistanceFactor -
        routineBonus
    )
  );

  return { commuteKm, baselineDailyPM25, protectedDailyPM25 };
}

/**
 * Compute Berkeley Earth cigarette equivalence, biological dose avoided (mg/g),
 * exposure drop percentage, and monthly/winter CO₂ savings.
 * @param {object} airData
 * @param {object} lifestyle
 * @param {{ commuteKm: number, baselineDailyPM25: number, protectedDailyPM25: number }} dailyExposure
 * @param {string[]} adoptedSwaps
 * @returns {object}
 */
function computeSavingsImpact(airData, lifestyle, dailyExposure, adoptedSwaps) {
  const C = SCIENTIFIC_CONSTANTS;
  const { commuteKm, baselineDailyPM25, protectedDailyPM25 } = dailyExposure;

  const outdoorCigarettes = +(airData.pm25 / C.BERKELEY_EARTH_UG_PER_CIG).toFixed(1);
  const baselineCigarettes = +(baselineDailyPM25 / C.BERKELEY_EARTH_UG_PER_CIG).toFixed(1);
  const protectedCigarettes = +(protectedDailyPM25 / C.BERKELEY_EARTH_UG_PER_CIG).toFixed(1);
  const cigarettesAvoided = Math.max(0, +(baselineCigarettes - protectedCigarettes).toFixed(1));

  const vulnerabilityWeight = +(
    (lifestyle.hasKids ? C.KIDS_VULNERABILITY_WEIGHT : 1) *
    (lifestyle.hasSeniors ? C.SENIORS_VULNERABILITY_WEIGHT : 1) *
    (lifestyle.hasAsthma ? C.ASTHMA_VULNERABILITY_WEIGHT : 1)
  ).toFixed(3);

  const pm25AvoidedMg = Math.max(
    0,
    +(
      ((baselineDailyPM25 - protectedDailyPM25) *
        C.ADULT_TIDAL_VOLUME_M3_DAY *
        vulnerabilityWeight) /
      C.UG_TO_MG
    ).toFixed(2)
  );
  const familyCount = Math.max(
    C.MIN_FAMILY_SIZE,
    Math.min(C.MAX_FAMILY_SIZE, Number(lifestyle.familySize || C.DEFAULT_FAMILY_SIZE))
  );
  const familyPm25AvoidedMgDay = +(pm25AvoidedMg * familyCount).toFixed(1);
  const winterFamilyPm25Grams = +(
    (familyPm25AvoidedMgDay * C.WINTER_SMOG_DAYS) /
    C.MG_TO_G
  ).toFixed(1);

  const activeSwaps = ECO_SWAPS_DATA.filter((s) => adoptedSwaps.includes(s.id));
  const totalCo2SavedMonth = activeSwaps.reduce((acc, s) => {
    if (s.id === "commute_metro") {
      return acc + Math.round((commuteKm / C.REFERENCE_COMMUTE_KM) * s.co2SavedKgMonth);
    }
    return acc + s.co2SavedKgMonth;
  }, 0);
  const winterCo2SavedKg = totalCo2SavedMonth * C.WINTER_MONTHS;
  const totalSwapPmDrop = activeSwaps.reduce((acc, s) => acc + s.pm25DropUg, 0);

  const exposureDropPct =
    baselineDailyPM25 > 0
      ? Math.max(
          0,
          Math.min(
            C.MAX_EXPOSURE_DROP_PCT,
            Math.round(((baselineDailyPM25 - protectedDailyPM25) / baselineDailyPM25) * C.PCT_MULTIPLIER)
          )
        )
      : 0;

  return {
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
    winterCo2SavedKg,
    totalSwapPmDrop
  };
}

/**
 * Compute personalized baseline vs. protected indoor/daily exposure, Berkeley Earth
 * cigarette equivalence, mg PM2.5 avoided, and monthly CO₂ savings.
 * @param {object} airData
 * @param {object} lifestyle
 * @param {object} [indoorActions={}]
 * @param {string[]} [adoptedSwaps=[]]
 * @param {object} [routineCompleted={}]
 * @returns {object}
 */
export function computePersonalMetrics(
  airData,
  lifestyle,
  indoorActions = {},
  adoptedSwaps = [],
  routineCompleted = {}
) {
  const homeObj = HOME_OPTIONS.find((h) => h.id === lifestyle.homeType) || HOME_OPTIONS[0];
  const commuteObj = COMMUTE_OPTIONS.find((c) => c.id === lifestyle.commuteMode) || COMMUTE_OPTIONS[1];

  const indoorExposure = computeIndoorExposure(
    airData,
    lifestyle,
    homeObj,
    indoorActions,
    adoptedSwaps
  );
  const dailyExposure = computeDailyExposure(
    airData,
    lifestyle,
    commuteObj,
    indoorExposure,
    adoptedSwaps,
    routineCompleted
  );
  const savingsImpact = computeSavingsImpact(airData, lifestyle, dailyExposure, adoptedSwaps);

  return {
    ...indoorExposure,
    baselineDailyPM25: dailyExposure.baselineDailyPM25,
    protectedDailyPM25: dailyExposure.protectedDailyPM25,
    ...savingsImpact,
    commuteObj,
    homeObj
  };
}

/**
 * Compute bedroom volume, Air Changes Per Hour (ACH), and clean-down cycle time
 * for a 280 m³/hr DIY Box-Fan + HEPA H13 unit.
 * @param {number} roomSqFt
 */
export function computeRoomAchStats(roomSqFt) {
  const C = SCIENTIFIC_CONSTANTS;
  const safeSqFt = Math.max(
    C.MIN_ROOM_SQFT,
    Math.min(C.MAX_ROOM_SQFT, Number(roomSqFt || C.DEFAULT_ROOM_SQFT))
  );
  const volumeM3 = Math.max(
    C.MIN_ROOM_VOLUME_M3,
    Math.round(safeSqFt * C.SQFT_TO_SQM * C.CEILING_HEIGHT_M)
  );
  const ach = +(C.DIY_HEPA_CADR_M3_HR / volumeM3).toFixed(1);
  const cleanCycleMins = Math.max(
    C.MIN_CLEAN_CYCLE_MINS,
    Math.round((volumeM3 / C.DIY_HEPA_CADR_M3_HR) * C.MINUTES_PER_HOUR)
  );
  return { volumeM3, ach, cleanCycleMins };
}

/**
 * Build 5 time-blocked low-emission daily routine steps synchronized to diurnal inversion.
 */
export function buildDailyRoutineBlocks(city, airData, lifestyle, safestWindow) {
  const isSevere = airData.aqi > SCIENTIFIC_CONSTANTS.SEVERE_AQI_THRESHOLD;
  const isModeratePlus = airData.aqi > SCIENTIFIC_CONSTANTS.MODERATE_PLUS_AQI_THRESHOLD;

  const morningSwap =
    lifestyle.hasSeniors || lifestyle.hasKids
      ? "Replace outdoor park walks with 20-minute indoor corridor strolls, pranayama, or mobility stretches."
      : isSevere
      ? "Move running/cardio indoors; deep inhalation above 200 AQI drives fine PM2.5 past nasal cilia."
      : "Keep outdoor exercise light and avoid main arterial roads before 9:30 AM.";

  const commuteGuidanceMap = {
    two_wheeler:
      "High-priority swap: take Metro/carpool today if possible, or wear a sealed N95 + wraparound glasses.",
    auto_bus: "Seat children away from open side curtains; ensure nose-clip N95 seal before boarding.",
    metro_car: "Switch car climate control to Internal Recirculate (never fresh-air intake in traffic).",
    wfh: "Keep work desk near sealed window away from main-road cross-drafts."
  };
  const commuteGuidance = commuteGuidanceMap[lifestyle.commuteMode] || commuteGuidanceMap.wfh;

  const cookingGuidance =
    lifestyle.cookingStyle === "gas_tadka"
      ? "Start kitchen chimney/exhaust 5 mins BEFORE heating oil, keep a lid on tadka, and avoid burning incense."
      : "Run induction + exhaust hood; swap evening agarbatti/dhoop for an LED or pure ghee diya.";

  const homeSealNote =
    lifestyle.homeType === "ground_roadside"
      ? "Low-floor priority: press foam weatherstrip along balcony & main door gaps to stop vehicle plume drift."
      : "Close bedroom doors and run HEPA / DIY box-fan filter on High for 4 air changes/hour.";

  return [
    {
      id: "morning_lockdown",
      time: "06:00 – 09:00 AM",
      title: "Morning Inversion Lockdown",
      category: "Zero-Exposure Start",
      action: morningSwap,
      why: `Winter ground cooling in ${city.name} traps overnight exhaust within 50m of the street until solar lift.`,
      directImpact: isSevere ? "-45% Morning Lung Dose" : "-25% Peak Inhalation",
      emissionImpact: "Zero cold-start idle trips"
    },
    {
      id: "commute_defense",
      time: "08:30 – 10:30 AM",
      title: "Low-Emission Commute Protocol",
      category: "Tailored Transit",
      action: commuteGuidance,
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
      action: cookingGuidance,
      why: "Unvented frying & incense combustion in sealed winter flats create spikes worse than outdoor traffic.",
      directImpact: "-78% Indoor PM2.5 Spike",
      emissionImpact: "Eliminates indoor PAHs"
    },
    {
      id: "night_recovery",
      time: "09:00 PM – 06:00 AM",
      title: "Night Bedroom Seal & RWA Guard Care",
      category: "8-Hour Lung Recovery",
      action: `${homeSealNote} Confirm society security guards use electric heaters instead of scrap wood fires.`,
      why: "Sleeping in <40 AQI bedroom air gives bronchial cilia 8 uninterrupted hours to clear daytime particulates.",
      directImpact: isModeratePlus ? "-115 AQI Bedroom Drop" : "Clean 8h Recovery",
      emissionImpact: "Stops 2.4 kg PM2.5/gate"
    }
  ];
}

export { buildWhatsAppBroadcasts, computeRwaMetrics } from "./rwaMetrics.js";
