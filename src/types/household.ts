/**
 * Household lifestyle profile, indoor mitigation, eco-swaps, routine, and RWA contracts.
 */

/** Daily commute mode options impacting street-level PM2.5 inhalation. */
export type CommuteMode = "two_wheeler" | "auto_bus" | "metro_car" | "wfh";

/** Residential building height and road-proximity exposure categories. */
export type HomeType = "ground_roadside" | "independent" | "high_rise";

/** Kitchen ventilation and cooking emission profiles. */
export type CookingStyle = "gas_tadka" | "induction_chimney";

/** User-configured household vulnerability, transit, and indoor source profile. */
export interface LifestyleProfile {
  /** Whether children live in the household (increases pediatric vulnerability weighting). */
  readonly hasKids: boolean;
  /** Whether older adults live in the household. */
  readonly hasSeniors: boolean;
  /** Whether any family member has asthma or chronic respiratory sensitivity. */
  readonly hasAsthma: boolean;
  /** Number of household members used to compute family PM2.5 dose avoided. */
  readonly familySize: number;
  /** Daily round-trip commute distance in kilometers. */
  readonly commuteKm: number;
  /** Primary daily commute mode. */
  readonly commuteMode: CommuteMode;
  /** Residential building elevation and roadside proximity category. */
  readonly homeType: HomeType;
  /** Primary kitchen cooking and exhaust configuration. */
  readonly cookingStyle: CookingStyle;
  /** Whether incense, agarbatti, or dhoop is burned indoors. */
  readonly burnsIncense: boolean;
}

/** Identifiers for the six low-cost indoor air quality protection hacks. */
export type IndoorActionKey =
  | "doorTape"
  | "wetMop"
  | "hepaFilter"
  | "kitchenExhaust"
  | "zeroSmokePrayer"
  | "plantCarbon";

/** Toggle map tracking active indoor protection measures. */
export type IndoorActionsMap = Record<IndoorActionKey, boolean>;

/** Toggle map tracking completed daily routine block IDs. */
export type RoutineCompletedMap = Record<string, boolean>;

/** Identifiers for society-wide Resident Welfare Association (RWA) pledges. */
export type RwaPledgeKey = "guardHeaters" | "dampMopping" | "noLeafBurning" | "noIdling";

/** Toggle map tracking active RWA community pledges. */
export type RwaPledgesMap = Record<RwaPledgeKey, boolean>;

export type {
  CommuteOption,
  EcoSwapSpec,
  HomeOption,
  IndoorHackSpec
} from "./householdCatalog";

export type {
  PersonalMetrics,
  RoomAchStats,
  RoutineBlock,
  RwaMetrics
} from "./householdMetrics";
