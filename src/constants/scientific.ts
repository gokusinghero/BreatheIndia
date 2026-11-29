/**
 * Frozen physical, physiological, WHO guideline, pollutant bound, and simulation constants.
 */

/** LocalStorage key namespace prefix for BreatheSafe state. */
export const STORAGE_PREFIX = "bs_" as const;
/** Maximum allowed character length for city and state labels. */
export const MAX_CITY_NAME_LEN = 80 as const;
/** Maximum allowed character length for city metadata strings (`smogDrivers`, `localTip`). */
export const MAX_CITY_META_LEN = 240 as const;
/** Maximum number of hourly trend points retained per telemetry snapshot. */
export const MAX_TREND_POINTS = 24 as const;
/** Maximum ambient AQI threshold where light outdoor walks remain acceptable. */
export const SAFE_WALK_MAX_AQI = 180 as const;
/** Ambient AQI threshold for severe respiratory emergency alerts and baseline scaling. */
export const SEVERE_ALERT_MIN_AQI = 350 as const;
/** Upper bound on the US-EPA AQI scale used for telemetry clamping and simulation. */
export const MAX_AQI_SCALE = 500 as const;
/** Upper clamping bound for parsed/simulated PM2.5 concentrations (µg/m³). */
export const MAX_POLLUTANT_PM25 = 500 as const;
/** Upper clamping bound for parsed PM10 concentrations (µg/m³). */
export const MAX_POLLUTANT_PM10 = 1000 as const;
/** Upper clamping bound for gaseous pollutant concentrations (µg/m³). */
export const MAX_GAS_UG = 1000 as const;
/** Upper clamping bound for carbon monoxide concentrations (µg/m³). */
export const MAX_CO_UG = 10000 as const;
/** Fraction of inhaled particulate dose passing through a fitted N95 respirator. */
export const N95_FILTER_RETENTION = 0.18 as const;
/** Percentage of particulate dose blocked by a fitted N95 respirator. */
export const N95_RETENTION_PCT: number = Math.round((1 - N95_FILTER_RETENTION) * 100);

/** Core physiological, infiltration, commute, and room-sizing simulation constants. */
export const SCIENTIFIC_CONSTANTS = Object.freeze({
  BERKELEY_EARTH_UG_PER_CIG: 22,
  ADULT_TIDAL_VOLUME_M3_DAY: 12,
  WINTER_SMOG_DAYS: 120,
  WINTER_MONTHS: 4,
  DIY_HEPA_CADR_M3_HR: 280,
  CEILING_HEIGHT_M: 2.74,
  SQFT_TO_SQM: 0.0929,
  COOKING_PENALTY_GAS_TADKA: 32,
  COOKING_PENALTY_CLEAN: 8,
  INCENSE_PENALTY_AQI: 38,
  INDOOR_SCALE_MIN: 0.35,
  INDOOR_SCALE_MAX: 1.15,
  INDOOR_SCALE_REF_AQI: 260,
  GUARD_HEATER_AMBIENT_RELIEF: 8,
  LEAF_COMPOST_AMBIENT_RELIEF: 5,
  GOOD_AQI_FLOOR_CAP: 15,
  MIN_PROTECTED_INDOOR_AQI: 24,
  MIN_PROTECTED_DAILY_PM25: 12,
  PROTECTED_INDOOR_FLOOR_RATIO: 0.6,
  PROTECTED_DAILY_FLOOR_RATIO: 0.5,
  UG_TO_MG: 1000,
  MG_TO_G: 1000,
  PCT_MULTIPLIER: 100,
  PM_RATIO_MIN: 0.45,
  PM_RATIO_MAX: 0.85,
  BASELINE_INDOOR_SHARE: 0.82,
  BASELINE_TRANSIT_SHARE: 0.18,
  PROTECTED_INDOOR_SHARE: 0.85,
  PROTECTED_TRANSIT_SHARE: 0.15,
  METRO_SWAP_MULT_REDUCTION: 0.35,
  MIN_EFFECTIVE_COMMUTE_MULT: 0.5,
  ROUTINE_BLOCK_PM25_BONUS: 3,
  MAX_EXPOSURE_DROP_PCT: 88,
  REFERENCE_COMMUTE_KM: 12,
  MIN_COMMUTE_KM: 2,
  MAX_COMMUTE_KM: 100,
  TRANSIT_DIST_BASE: 0.7,
  TRANSIT_DIST_SLOPE: 0.3,
  TRANSIT_DIST_MIN_FACTOR: 0.6,
  TRANSIT_DIST_MAX_FACTOR: 1.6,
  KIDS_VULNERABILITY_WEIGHT: 1.15,
  SENIORS_VULNERABILITY_WEIGHT: 1.1,
  ASTHMA_VULNERABILITY_WEIGHT: 1.15,
  MIN_FAMILY_SIZE: 1,
  MAX_FAMILY_SIZE: 20,
  DEFAULT_FAMILY_SIZE: 4,
  MIN_ROOM_SQFT: 60,
  MAX_ROOM_SQFT: 1000,
  DEFAULT_ROOM_SQFT: 150,
  MIN_ROOM_VOLUME_M3: 15,
  MIN_CLEAN_CYCLE_MINS: 8,
  MINUTES_PER_HOUR: 60,
  SEVERE_AQI_THRESHOLD: 200,
  MODERATE_PLUS_AQI_THRESHOLD: 100
});

/** WHO 24-hour / 8-hour air quality guideline limits (µg/m³) and chart bounds. */
export const WHO_THRESHOLDS = Object.freeze({
  PM25_24H_UG: 15,
  PM10_24H_UG: 45,
  NO2_24H_UG: 25,
  SO2_24H_UG: 40,
  O3_24H_UG: 100,
  CO_24H_UG: 4000,
  CHART_MAX_AQI: 380,
  DIURNAL_SLIDER_MAX_INDEX: 5
});

/** Visual progress-bar scaling multipliers against WHO guideline limits. */
export const WHO_BAR_SCALES = Object.freeze({
  PM25: 18,
  PM10: 20,
  NO2: 25,
  SO2: 20,
  O3: 25,
  CO: 20
});

export {
  DEFAULT_RWA_WIDGET_ACTIONS,
  DEFAULT_SOCIETY_FALLBACK,
  MAX_SOCIETY_NAME_LENGTH,
  PURIFIER_BENCHMARK,
  RWA_CONSTANTS,
  RWA_FALLBACK_AUDIENCE,
  RWA_WIDGET_ACTION_OPTIONS,
  compute3YrTco,
  computeDiy3YrSavings,
  type PurifierTcoSpec
} from "./rwaConstants";
