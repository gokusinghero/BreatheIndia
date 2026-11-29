/**
 * Public state interface and localStorage keys for `useHouseholdPreferences`.
 */

import type React from "react";
import { STORAGE_PREFIX } from "../constants/scientific";
import type {
  IndoorActionsMap,
  LifestyleProfile,
  PersonalMetrics,
  RoomAchStats,
  RoutineBlock,
  RoutineCompletedMap,
  RwaMetrics,
  RwaPledgesMap
} from "../types/household";

export type { RwaPledgeKey } from "../types/household";

/** Namespaced localStorage keys persisted by `useHouseholdPreferences`. */
export const PREF_STORAGE_KEYS = Object.freeze({
  LIFESTYLE: `${STORAGE_PREFIX}lifestyle`,
  ROUTINE: `${STORAGE_PREFIX}routine`,
  INDOOR: `${STORAGE_PREFIX}indoor`,
  ROOM: `${STORAGE_PREFIX}room_sqft`,
  SWAPS: `${STORAGE_PREFIX}swaps`,
  RWA: `${STORAGE_PREFIX}rwa_pledges`,
  SOCIETY: `${STORAGE_PREFIX}society_name`,
  FLATS: `${STORAGE_PREFIX}flat_count`
});

/** State and actions exposed by `useHouseholdPreferences`. */
export interface HouseholdPreferencesState {
  /** Configured household vulnerability, transit, and cooking profile. */
  readonly lifestyle: LifestyleProfile;
  /** Setter updating the household lifestyle profile. */
  readonly setLifestyle: React.Dispatch<React.SetStateAction<LifestyleProfile>>;
  /** Map tracking completed daily defense routine block IDs. */
  readonly routineCompleted: RoutineCompletedMap;
  /** Setter updating daily routine completion toggles. */
  readonly setRoutineCompleted: React.Dispatch<React.SetStateAction<RoutineCompletedMap>>;
  /** Map tracking active indoor air quality protection hacks. */
  readonly indoorActions: IndoorActionsMap;
  /** Setter updating indoor protection hack toggles. */
  readonly setIndoorActions: React.Dispatch<React.SetStateAction<IndoorActionsMap>>;
  /** Configured bedroom floor area in square feet for DIY purifier ACH sizing. */
  readonly roomSqFt: number;
  /** Setter updating bedroom floor area in square feet. */
  readonly setRoomSqFt: React.Dispatch<React.SetStateAction<number>>;
  /** Identifiers of adopted personal and neighborhood eco-swaps. */
  readonly adoptedSwaps: readonly string[];
  /** Toggle adoption status for a given eco-swap identifier. */
  readonly toggleSwap: (id: string) => void;
  /** Map tracking active society-wide RWA community pledges. */
  readonly rwaPledges: RwaPledgesMap;
  /** Setter updating RWA community pledge toggles. */
  readonly setRwaPledges: React.Dispatch<React.SetStateAction<RwaPledgesMap>>;
  /** Configured residential society or neighborhood name. */
  readonly societyName: string;
  /** Setter updating the residential society name. */
  readonly setSocietyName: React.Dispatch<React.SetStateAction<string>>;
  /** Configured apartment flat count in the society. */
  readonly flatCount: number;
  /** Setter updating the society apartment flat count. */
  readonly setFlatCount: React.Dispatch<React.SetStateAction<number>>;
  /** Computed personal and family PM2.5 dose, cigarette equivalence, and CO2 metrics. */
  readonly metrics: PersonalMetrics;
  /** Computed bedroom volume, ACH, and clean-down cycle statistics. */
  readonly roomAchStats: RoomAchStats;
  /** Synchronized 5-step daily defense routine blocks. */
  readonly routineBlocks: readonly RoutineBlock[];
  /** Computed collective RWA pollution and CO2 prevention metrics. */
  readonly rwaMetrics: RwaMetrics;
  /** Comma-separated summary of active indoor protection titles. */
  readonly activeHackNames: string;
  /** Comma-separated summary of adopted eco-swap categories. */
  readonly activeSwapNames: string;
  /** Reset all household, indoor, swap, routine, and RWA preferences to defaults. */
  readonly resetPreferences: () => void;
}
