/**
 * Runtime schema type guards for persisted BreatheSafe localStorage entries.
 */

import { RWA_CONSTANTS, SCIENTIFIC_CONSTANTS } from "../constants/scientific";
import type { CommuteMode, CookingStyle, HomeType, LifestyleProfile } from "../types/household";

export {
  createBooleanMapValidator,
  isValidAdoptedSwaps,
  isValidIndoorActions,
  isValidRoutineMap,
  isValidRwaMap,
  isValidStringArray
} from "./collectionSchemas";
export { isValidAirData, isValidCity, sanitizeCity } from "./telemetrySchemas";

const VALID_COMMUTE_MODES = new Set<CommuteMode>(["two_wheeler", "auto_bus", "metro_car", "wfh"]);
const VALID_HOME_TYPES = new Set<HomeType>(["ground_roadside", "independent", "high_rise"]);
const VALID_COOKING_STYLES = new Set<CookingStyle>(["gas_tadka", "induction_chimney"]);

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

function isFiniteNumber(val: unknown): val is number {
  return typeof val === "number" && Number.isFinite(val);
}

/**
 * Runtime type guard for finite numbers within inclusive bounds `[min, max]`.
 *
 * @param val - Candidate numeric value.
 * @param min - Inclusive minimum bound.
 * @param max - Inclusive maximum bound.
 * @returns True if `val` is a finite number inside `[min, max]`.
 */
export function isPositiveBoundedNumber(val: unknown, min: number, max: number): val is number {
  return isFiniteNumber(val) && val >= min && val <= max;
}

/**
 * Runtime type guard for finite integer counters within inclusive bounds `[min, max]`.
 *
 * @param val - Candidate integer value.
 * @param min - Inclusive minimum integer bound.
 * @param max - Inclusive maximum integer bound.
 * @returns True if `val` is an integer inside `[min, max]`.
 */
export function isValidIntegerCount(val: unknown, min: number, max: number): val is number {
  return typeof val === "number" && Number.isInteger(val) && val >= min && val <= max;
}

/**
 * Runtime type guard for persisted `LifestyleProfile` entries.
 *
 * @param val - Unknown parsed JSON value to validate.
 * @returns True if `val` conforms to `LifestyleProfile`.
 */
export function isValidLifestyle(val: unknown): val is LifestyleProfile {
  if (!isPlainRecord(val)) return false;
  if (typeof val.commuteMode !== "string" || !VALID_COMMUTE_MODES.has(val.commuteMode as CommuteMode)) return false;
  if (typeof val.homeType !== "string" || !VALID_HOME_TYPES.has(val.homeType as HomeType)) return false;
  if (typeof val.cookingStyle !== "string" || !VALID_COOKING_STYLES.has(val.cookingStyle as CookingStyle)) return false;
  const booleanFields: readonly (keyof LifestyleProfile)[] = ["hasKids", "hasSeniors", "hasAsthma", "burnsIncense"];
  if (booleanFields.some((field) => typeof val[field] !== "boolean")) return false;
  return (
    isValidIntegerCount(val.familySize, SCIENTIFIC_CONSTANTS.MIN_FAMILY_SIZE, SCIENTIFIC_CONSTANTS.MAX_FAMILY_SIZE) &&
    isPositiveBoundedNumber(val.commuteKm, SCIENTIFIC_CONSTANTS.MIN_COMMUTE_KM, SCIENTIFIC_CONSTANTS.MAX_COMMUTE_KM)
  );
}

/**
 * Runtime type guard for bounded bedroom floor area in square feet.
 *
 * @param val - Candidate room area value.
 * @returns True if `val` is a valid bedroom square-footage number.
 */
export const isValidRoomSqFt = (val: unknown): val is number =>
  isPositiveBoundedNumber(val, SCIENTIFIC_CONSTANTS.MIN_ROOM_SQFT, SCIENTIFIC_CONSTANTS.MAX_ROOM_SQFT);

/**
 * Runtime type guard for bounded society apartment count integers.
 *
 * @param val - Candidate flat count value.
 * @returns True if `val` is a valid society flat count integer.
 */
export const isValidFlatCount = (val: unknown): val is number =>
  isValidIntegerCount(val, RWA_CONSTANTS.MIN_FLATS, RWA_CONSTANTS.MAX_FLATS);

/**
 * Runtime type guard for plain string values.
 *
 * @param val - Candidate value.
 * @returns True if `val` is a string.
 */
export function isValidString(val: unknown): val is string {
  return typeof val === "string";
}
