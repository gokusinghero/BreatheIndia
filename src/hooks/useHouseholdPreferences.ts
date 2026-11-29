/**
 * Hook managing household profile, indoor hacks, eco swaps, RWA pledges,
 * debounced persistence, and derived exposure/impact calculations.
 */

import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_SOCIETY_FALLBACK,
  MAX_SOCIETY_NAME_LENGTH,
  RWA_CONSTANTS,
  SCIENTIFIC_CONSTANTS
} from "../constants/scientific";
import {
  DEFAULT_ADOPTED_SWAPS,
  DEFAULT_INDOOR_ACTIONS,
  DEFAULT_LIFESTYLE,
  DEFAULT_ROUTINE_COMPLETED,
  DEFAULT_RWA_PLEDGES
} from "../data/defaults";
import { ECO_SWAPS_DATA, INDOOR_HACKS_DATA } from "../data/swapsAndHacks";
import type {
  IndoorActionKey,
  IndoorActionsMap,
  LifestyleProfile,
  RoutineCompletedMap,
  RwaPledgesMap
} from "../types/household";
import type { AirData, City } from "../types/telemetry";
import { computePersonalMetrics, computeRoomAchStats } from "../utils/metrics";
import { buildDailyRoutineBlocks } from "../utils/routineBuilder";
import { computeRwaMetrics } from "../utils/rwaMetrics";
import {
  isValidAdoptedSwaps,
  isValidFlatCount,
  isValidIndoorActions,
  isValidLifestyle,
  isValidRoomSqFt,
  isValidRoutineMap,
  isValidRwaMap,
  isValidString
} from "../utils/schemas";
import { sanitizeText } from "../utils/security";
import { loadStored } from "../utils/storage";
import { PREF_STORAGE_KEYS, type HouseholdPreferencesState } from "./householdPreferencesTypes";
import { useDebouncedStorage } from "./useDebouncedStorage";

export type { HouseholdPreferencesState, RwaPledgeKey } from "./householdPreferencesTypes";

/**
 * Manage household profile, indoor protections, eco-swaps, RWA pledges, and derived metrics.
 *
 * @param city - Active monitoring city profile.
 * @param effectiveAirData - Active ambient or simulated air quality telemetry.
 * @param safestWindowLabel - Formatted diurnal safest ventilation window label.
 * @returns Household preferences state, setters, derived metrics, and reset handler.
 */
export function useHouseholdPreferences(
  city: City,
  effectiveAirData: AirData,
  safestWindowLabel: string
): HouseholdPreferencesState {
  const [lifestyle, setLifestyle] = useState<LifestyleProfile>(() =>
    loadStored(PREF_STORAGE_KEYS.LIFESTYLE, DEFAULT_LIFESTYLE, isValidLifestyle)
  );
  const [routineCompleted, setRoutineCompleted] = useState<RoutineCompletedMap>(() =>
    loadStored(PREF_STORAGE_KEYS.ROUTINE, DEFAULT_ROUTINE_COMPLETED, isValidRoutineMap)
  );
  const [indoorActions, setIndoorActions] = useState<IndoorActionsMap>(() =>
    loadStored(PREF_STORAGE_KEYS.INDOOR, DEFAULT_INDOOR_ACTIONS, isValidIndoorActions)
  );
  const [roomSqFt, setRoomSqFt] = useState<number>(() =>
    loadStored(PREF_STORAGE_KEYS.ROOM, SCIENTIFIC_CONSTANTS.DEFAULT_ROOM_SQFT, isValidRoomSqFt)
  );
  const [adoptedSwaps, setAdoptedSwaps] = useState<readonly string[]>(() =>
    loadStored(PREF_STORAGE_KEYS.SWAPS, DEFAULT_ADOPTED_SWAPS, isValidAdoptedSwaps)
  );
  const [rwaPledges, setRwaPledges] = useState<RwaPledgesMap>(() =>
    loadStored(PREF_STORAGE_KEYS.RWA, DEFAULT_RWA_PLEDGES, isValidRwaMap)
  );
  const [societyName, setSocietyName] = useState<string>(
    () =>
      sanitizeText(loadStored(PREF_STORAGE_KEYS.SOCIETY, DEFAULT_SOCIETY_FALLBACK, isValidString), MAX_SOCIETY_NAME_LENGTH) ||
      DEFAULT_SOCIETY_FALLBACK
  );
  const [flatCount, setFlatCount] = useState<number>(() =>
    loadStored(PREF_STORAGE_KEYS.FLATS, RWA_CONSTANTS.DEFAULT_FLATS, isValidFlatCount)
  );

  useDebouncedStorage(PREF_STORAGE_KEYS.LIFESTYLE, lifestyle);
  useDebouncedStorage(PREF_STORAGE_KEYS.ROUTINE, routineCompleted);
  useDebouncedStorage(PREF_STORAGE_KEYS.INDOOR, indoorActions);
  useDebouncedStorage(PREF_STORAGE_KEYS.ROOM, roomSqFt);
  useDebouncedStorage(PREF_STORAGE_KEYS.SWAPS, adoptedSwaps);
  useDebouncedStorage(PREF_STORAGE_KEYS.RWA, rwaPledges);
  useDebouncedStorage(PREF_STORAGE_KEYS.SOCIETY, societyName);
  useDebouncedStorage(PREF_STORAGE_KEYS.FLATS, flatCount);

  const metrics = useMemo(
    () => computePersonalMetrics(effectiveAirData, lifestyle, indoorActions, adoptedSwaps, routineCompleted),
    [effectiveAirData, lifestyle, indoorActions, adoptedSwaps, routineCompleted]
  );
  const roomAchStats = useMemo(() => computeRoomAchStats(roomSqFt), [roomSqFt]);
  const routineBlocks = useMemo(
    () => buildDailyRoutineBlocks(city, effectiveAirData, lifestyle, safestWindowLabel),
    [city, effectiveAirData, lifestyle, safestWindowLabel]
  );
  const rwaMetrics = useMemo(() => computeRwaMetrics(flatCount, rwaPledges), [flatCount, rwaPledges]);
  const activeHackNames = useMemo(
    () => INDOOR_HACKS_DATA.filter((h) => indoorActions[h.key as IndoorActionKey]).map((h) => h.title).join(", ") || "None",
    [indoorActions]
  );
  const activeSwapNames = useMemo(
    () => ECO_SWAPS_DATA.filter((s) => adoptedSwaps.includes(s.id)).map((s) => s.category).join(", ") || "None",
    [adoptedSwaps]
  );

  const toggleSwap = useCallback((id: string): void => {
    setAdoptedSwaps((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }, []);

  const resetPreferences = useCallback((): void => {
    setLifestyle(DEFAULT_LIFESTYLE);
    setRoutineCompleted(DEFAULT_ROUTINE_COMPLETED);
    setIndoorActions(DEFAULT_INDOOR_ACTIONS);
    setRoomSqFt(SCIENTIFIC_CONSTANTS.DEFAULT_ROOM_SQFT);
    setAdoptedSwaps(DEFAULT_ADOPTED_SWAPS);
    setRwaPledges(DEFAULT_RWA_PLEDGES);
    setSocietyName(DEFAULT_SOCIETY_FALLBACK);
    setFlatCount(RWA_CONSTANTS.DEFAULT_FLATS);
  }, []);

  return useMemo(
    () => ({
      lifestyle, setLifestyle, routineCompleted, setRoutineCompleted, indoorActions, setIndoorActions,
      roomSqFt, setRoomSqFt, adoptedSwaps, toggleSwap, rwaPledges, setRwaPledges, societyName, setSocietyName,
      flatCount, setFlatCount, metrics, roomAchStats, routineBlocks, rwaMetrics, activeHackNames, activeSwapNames, resetPreferences
    }),
    [
      lifestyle, routineCompleted, indoorActions, roomSqFt, adoptedSwaps, toggleSwap, rwaPledges, societyName,
      flatCount, metrics, roomAchStats, routineBlocks, rwaMetrics, activeHackNames, activeSwapNames, resetPreferences
    ]
  );
}
