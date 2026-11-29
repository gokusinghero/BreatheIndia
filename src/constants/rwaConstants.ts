/**
 * Resident Welfare Association (RWA) society-scale mitigation constants,
 * circular fallback labels, and 3-year purifier Total Cost of Ownership (TCO) benchmarks.
 */

/** Fallback society name used when user input is blank or omitted. */
export const DEFAULT_SOCIETY_FALLBACK = "Our Society" as const;

/** Fallback audience label used in RWA widget circulars when society name is blank. */
export const RWA_FALLBACK_AUDIENCE = "Residents" as const;

/** Maximum allowed character length for society names. */
export const MAX_SOCIETY_NAME_LENGTH = 80 as const;

/** Default pre-selected RWA resolutions in the interactive circular builder widget. */
export const DEFAULT_RWA_WIDGET_ACTIONS: readonly string[] = Object.freeze([
  "Ban Dry Sweeping",
  "Guard Electric Heaters"
]);

/** Full list of selectable RWA resolution options in the interactive circular builder widget. */
export const RWA_WIDGET_ACTION_OPTIONS: readonly string[] = Object.freeze([
  "Ban Dry Sweeping",
  "Guard Electric Heaters",
  "No Gate Idling",
  "Leaf Compost Pit"
]);

/** Resident Welfare Association (RWA) society-scale mitigation constants. */
export const RWA_CONSTANTS = Object.freeze({
  MIN_FLATS: 20,
  MAX_FLATS: 1000,
  DEFAULT_FLATS: 120,
  FLATS_PER_GATE: 40,
  GUARD_HEATER_UNIT_COST_INR: 899,
  GUARD_HEATER_PM25_KG_NIGHT: 2.4,
  GUARD_FIRE_CO2_KG_MONTH: 320,
  CARPOOL_SHARE_RATE: 0.18,
  WET_MOP_ADOPTION_SHARE: 0.4,
  DAYS_PER_MONTH: 30,
  DAILY_COMMUTE_CO2_KG: 3.5,
  DAMP_MOP_PM_KG_FLAT_DAY: 0.012,
  NO_LEAF_BURN_PM_KG_DAY: 0.4,
  LEAF_COMPOST_CO2_KG_MONTH: 180,
  NO_IDLING_PM_KG_VEHICLE_DAY: 0.03,
  NO_IDLING_CO2_KG_VEHICLE_DAY: 0.65,
  PLEDGE_WEIGHT: 0.12
});

/** Unified 3-year purifier Total Cost of Ownership (TCO) benchmark constants in INR. */
export const PURIFIER_BENCHMARK = Object.freeze({
  DIY_INITIAL_RS: 1800,
  DIY_ANNUAL_FILTER_RS: 900,
  DIY_WATTS: 32,
  DIY_CADR: 280,
  MID_INITIAL_RS: 11500,
  MID_ANNUAL_FILTER_RS: 4200,
  MID_WATTS: 45,
  MID_CADR: 310,
  PRO_INITIAL_RS: 32000,
  PRO_ANNUAL_FILTER_RS: 8500,
  PRO_WATTS: 60,
  PRO_CADR: 400,
  TCO_YEARS: 3,
  POWER_COST_3YR_PER_WATT_RS: 48
});

/** Input specification for computing 3-year purifier Total Cost of Ownership. */
export interface PurifierTcoSpec {
  /** Initial hardware purchase price in INR. */
  readonly initial: number;
  /** Annual replacement filter cost in INR. */
  readonly annualFilter: number;
  /** Continuous operating power draw in watts. */
  readonly watts: number;
}

/**
 * Compute 3-year Total Cost of Ownership (INR) including hardware, 2 filter swaps, and power.
 *
 * @param row - Purifier hardware, filter, and wattage specification.
 * @returns Total 3-year cost of ownership in INR.
 */
export function compute3YrTco(row: PurifierTcoSpec): number {
  const filterYears = PURIFIER_BENCHMARK.TCO_YEARS - 1;
  return (
    row.initial +
    row.annualFilter * filterYears +
    row.watts * PURIFIER_BENCHMARK.POWER_COST_3YR_PER_WATT_RS
  );
}

/**
 * Compute exact 3-year INR savings of the DIY HEPA build versus a mid-range branded purifier.
 *
 * @returns Non-negative 3-year INR savings for the DIY HEPA purifier.
 */
export function computeDiy3YrSavings(): number {
  const diy = compute3YrTco({
    initial: PURIFIER_BENCHMARK.DIY_INITIAL_RS,
    annualFilter: PURIFIER_BENCHMARK.DIY_ANNUAL_FILTER_RS,
    watts: PURIFIER_BENCHMARK.DIY_WATTS
  });
  const mid = compute3YrTco({
    initial: PURIFIER_BENCHMARK.MID_INITIAL_RS,
    annualFilter: PURIFIER_BENCHMARK.MID_ANNUAL_FILTER_RS,
    watts: PURIFIER_BENCHMARK.MID_WATTS
  });
  return Math.max(0, mid - diy);
}
