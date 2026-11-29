/**
 * Commute, home infiltration, indoor protection hack, and eco-swap catalog contracts.
 */

import type { CommuteMode, HomeType, IndoorActionKey } from "./household";

/** Commute option metadata including transit particulate multiplier and guidance note. */
export interface CommuteOption {
  /** Commute mode identifier. */
  readonly id: CommuteMode;
  /** Human-readable commute option label. */
  readonly label: string;
  /** Relative street-level particulate inhalation multiplier. */
  readonly mult: number;
  /** Short clinical rationale describing transit exposure. */
  readonly note: string;
}

/** Home type metadata including outdoor smog infiltration factor. */
export interface HomeOption {
  /** Residential building category identifier. */
  readonly id: HomeType;
  /** Human-readable home elevation/proximity label. */
  readonly label: string;
  /** Ambient-to-indoor infiltration ratio `[0, 1]`. */
  readonly infiltration: number;
}

/** Specification card for an actionable indoor smog protection hack. */
export interface IndoorHackSpec {
  /** Unique toggle key in `IndoorActionsMap`. */
  readonly key: IndoorActionKey;
  /** Numbered action title shown in the Indoor tab. */
  readonly title: string;
  /** Practical implementation steps for households. */
  readonly desc: string;
  /** Scientific explanation of why the measure reduces dose. */
  readonly why: string;
  /** Estimated indoor AQI reduction at baseline smog levels. */
  readonly aqiDrop: number;
  /** Estimated indoor PM2.5 reduction in µg/m³. */
  readonly pmDrop: number;
  /** Approximate upfront cost label in INR. */
  readonly cost: string;
  /** Short impact badge text. */
  readonly badge: string;
}

/** Specification card for a personal or neighborhood low-emission eco-swap. */
export interface EcoSwapSpec {
  /** Unique identifier for persistence and lookup. */
  readonly id: string;
  /** Domain category label (e.g., `"Low-Emission Commute"`). */
  readonly category: string;
  /** Actionable eco-swap title. */
  readonly title: string;
  /** Baseline polluting behavior being replaced. */
  readonly from: string;
  /** Recommended low-emission alternative. */
  readonly to: string;
  /** Mechanism explaining health and emission benefits. */
  readonly why: string;
  /** Estimated personal PM2.5 concentration drop in µg/m³. */
  readonly pm25DropUg: number;
  /** Estimated monthly CO2 emissions avoided in kg. */
  readonly co2SavedKgMonth: number;
  /** Monthly cost or savings impact in INR. */
  readonly rupeeDeltaMonth: string;
  /** Concise summary badge highlighting health and carbon impact. */
  readonly impactBadge: string;
  /** Setup or equipment cost label. */
  readonly cost: string;
}
