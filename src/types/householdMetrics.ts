/**
 * Derived household exposure metrics, room ACH statistics, routine blocks, and RWA impact contracts.
 */

import type { CommuteOption, HomeOption } from "./householdCatalog";

/** Computed personal and family PM2.5 dose, cigarette equivalence, and CO2 metrics. */
export interface PersonalMetrics {
  /** Estimated indoor AQI without active indoor protection hacks. */
  readonly unshieldedIndoorAQI: number;
  /** Estimated indoor AQI after active hacks and neighborhood relief. */
  readonly protectedIndoorAQI: number;
  /** Unshielded indoor PM2.5 concentration in µg/m³. */
  readonly unshieldedPM25: number;
  /** Protected indoor PM2.5 concentration in µg/m³. */
  readonly protectedPM25: number;
  /** Time-weighted daily baseline PM2.5 exposure in µg/m³. */
  readonly baselineDailyPM25: number;
  /** Time-weighted daily protected PM2.5 exposure in µg/m³. */
  readonly protectedDailyPM25: number;
  /** Outdoor ambient Berkeley Earth cigarette equivalence per day. */
  readonly outdoorCigarettes: number;
  /** Baseline unshielded daily cigarette equivalence per person. */
  readonly baselineCigarettes: number;
  /** Protected daily cigarette equivalence per person. */
  readonly protectedCigarettes: number;
  /** Daily cigarettes avoided per person via active protections. */
  readonly cigarettesAvoided: number;
  /** Combined physiological vulnerability multiplier for kids, seniors, and asthma. */
  readonly vulnerabilityWeight: number;
  /** Daily PM2.5 mass avoided per adult equivalent in mg. */
  readonly pm25AvoidedMg: number;
  /** Total daily PM2.5 mass avoided across the household in mg. */
  readonly familyPm25AvoidedMgDay: number;
  /** Total 120-day winter PM2.5 mass avoided by the family in grams. */
  readonly winterFamilyPm25Grams: number;
  /** Percentage reduction between baseline and protected daily exposure. */
  readonly exposureDropPct: number;
  /** Total monthly CO2 emissions avoided from adopted swaps in kg. */
  readonly totalCo2SavedMonth: number;
  /** Total 4-month winter CO2 emissions avoided in kg. */
  readonly winterCo2SavedKg: number;
  /** Cumulative nominal PM2.5 drop across adopted eco-swaps in µg/m³. */
  readonly totalSwapPmDrop: number;
  /** Resolved commute metadata matching the user's profile. */
  readonly commuteObj: CommuteOption;
  /** Resolved home metadata matching the user's profile. */
  readonly homeObj: HomeOption;
}

/** Bedroom volume, Air Changes Per Hour (ACH), and clean-down cycle statistics. */
export interface RoomAchStats {
  /** Calculated bedroom air volume in cubic meters. */
  readonly volumeM3: number;
  /** Air changes per hour achieved by the 280 m³/hr DIY HEPA build. */
  readonly ach: number;
  /** Minutes required to cycle one full room volume through the filter. */
  readonly cleanCycleMins: number;
}

/** Single time-blocked step in the synchronized daily clean-air routine. */
export interface RoutineBlock {
  /** Stable block identifier used for completion tracking. */
  readonly id: string;
  /** Local time window label for this defense step. */
  readonly time: string;
  /** Concise title of the routine block. */
  readonly title: string;
  /** Thematic category badge text. */
  readonly category: string;
  /** Concrete household instruction tailored to user profile. */
  readonly action: string;
  /** Atmospheric or physiological rationale. */
  readonly why: string;
  /** Quantified direct exposure reduction impact. */
  readonly directImpact: string;
  /** Quantified community or emission reduction impact. */
  readonly emissionImpact: string;
}

/** Computed collective Resident Welfare Association (RWA) pollution & CO2 savings. */
export interface RwaMetrics {
  /** Clamped total number of apartment units in the society. */
  readonly flatCount: number;
  /** Estimated number of security gates based on apartment count. */
  readonly gates: number;
  /** Estimated daily vehicles shifted via carpool/no-idling pledges. */
  readonly vehiclesShifted: number;
  /** Estimated households adopting damp corridor/home mopping. */
  readonly householdsWetMop: number;
  /** Collective daily PM2.5 prevented in kg. */
  readonly dailyPmSavedKg: number;
  /** Collective monthly PM2.5 prevented in kg. */
  readonly totalPmSavedKgMonth: number;
  /** Collective monthly CO2 prevented in kg. */
  readonly co2SavedKgMonth: number;
  /** Collective 120-day winter PM2.5 prevented in kg. */
  readonly winterPmSavedKg: number;
  /** Pooled one-time cost per flat in INR to equip guard booths with heaters. */
  readonly costPerFlatHeater: number;
}
