/**
 * Runtime schema type guards for boolean toggle maps and bounded string arrays.
 */

import { ROUTINE_BLOCK_IDS } from "../data/defaults";
import { ECO_SWAPS_DATA } from "../data/swapsAndHacks";
import type { IndoorActionsMap, RoutineCompletedMap, RwaPledgesMap } from "../types/household";

const MAX_STRING_ARRAY_ITEM_LEN = 64;
const VALID_SWAP_IDS = ECO_SWAPS_DATA.map((s) => s.id);

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === "object" && !Array.isArray(val);
}

/**
 * Build a runtime type guard for boolean state maps with optional allowlisted keys.
 *
 * @param allowedKeys - Optional array of permitted map keys.
 * @returns Type guard predicate validating plain boolean records.
 */
export function createBooleanMapValidator<T extends Record<string, boolean>>(
  allowedKeys?: readonly (keyof T)[]
): (val: unknown) => val is T {
  const allowedSet = allowedKeys ? new Set<string>(allowedKeys as readonly string[]) : null;
  return (val: unknown): val is T => {
    if (!isPlainRecord(val)) return false;
    return Object.entries(val).every(([k, v]) => typeof v === "boolean" && (!allowedSet || allowedSet.has(k)));
  };
}

/**
 * Runtime type guard for persisted string arrays with optional allowlist checking.
 *
 * @param val - Candidate array value.
 * @param allowedValues - Optional allowlist of permitted string entries.
 * @returns True if `val` is an array of bounded strings matching `allowedValues`.
 */
export function isValidStringArray(val: unknown, allowedValues?: readonly string[]): val is readonly string[] {
  if (!Array.isArray(val)) return false;
  const allowedSet = allowedValues ? new Set(allowedValues) : null;
  return val.every(
    (item) => typeof item === "string" && item.length <= MAX_STRING_ARRAY_ITEM_LEN && (!allowedSet || allowedSet.has(item))
  );
}

/** Runtime type guard for persisted indoor protection action maps. */
export const isValidIndoorActions = createBooleanMapValidator<IndoorActionsMap>([
  "doorTape",
  "wetMop",
  "hepaFilter",
  "kitchenExhaust",
  "zeroSmokePrayer",
  "plantCarbon"
]);

/** Runtime type guard for persisted routine completion maps limited to known block IDs. */
export const isValidRoutineMap = createBooleanMapValidator<RoutineCompletedMap>(ROUTINE_BLOCK_IDS);

/** Runtime type guard for persisted RWA pledge maps. */
export const isValidRwaMap = createBooleanMapValidator<RwaPledgesMap>([
  "guardHeaters",
  "dampMopping",
  "noLeafBurning",
  "noIdling"
]);

/**
 * Runtime type guard for adopted eco-swap identifier arrays against known swap IDs.
 *
 * @param val - Candidate adopted swap list.
 * @returns True if all entries are valid known eco-swap IDs.
 */
export const isValidAdoptedSwaps = (val: unknown): val is readonly string[] =>
  isValidStringArray(val, VALID_SWAP_IDS);
