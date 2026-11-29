/**
 * Telemetry, location, diurnal trend, AQI classification, and navigation types.
 */

/** Primary navigation tab identifiers in the application shell. */
export type TabId = "dashboard" | "routine" | "indoor" | "swaps" | "whatsapp" | "ai";

/** Regional atmospheric dispersion regime classifications across India. */
export type RegionType = "indo-gangetic" | "industrial" | "coastal" | "peninsular" | "traffic" | "urban";

/** Geographic monitoring city profile with optional regional smog guidance. */
export interface City {
  /** Human-readable city or GPS station display name. */
  readonly name: string;
  /** State, union territory, or telemetry source label. */
  readonly state: string;
  /** Optional country name returned by geocoding lookups. */
  readonly country?: string;
  /** Latitude in decimal degrees `[-90, 90]`. */
  readonly lat: number;
  /** Longitude in decimal degrees `[-180, 180]`. */
  readonly lon: number;
  /** Optional regional dispersion regime tag. */
  readonly regionType?: RegionType;
  /** Optional summary of dominant local pollution drivers. */
  readonly smogDrivers?: string;
  /** Optional practical mitigation guidance for the city. */
  readonly localTip?: string;
}

/** Inferred atmospheric driver summary and practical mitigation tip for a location. */
export interface LocationProfile {
  /** Summary of primary local smog and aerosol drivers. */
  readonly smogDrivers: string;
  /** Actionable local mitigation recommendation. */
  readonly localTip: string;
  /** Inferred regional atmospheric regime. */
  readonly regionType: RegionType;
}

/** Single sampled point on the 24-hour diurnal AQI and PM2.5 curve. */
export interface HourlyTrendPoint {
  /** Formatted local hour label (e.g., `"6 AM"`). */
  readonly time: string;
  /** US-EPA AQI value for the sampled hour. */
  readonly aqi: number;
  /** Fine particulate concentration in µg/m³ for the sampled hour. */
  readonly pm25: number;
}

/** Live or simulated ambient air quality telemetry snapshot. */
export interface AirData {
  /** Current US-EPA AQI score. */
  readonly aqi: number;
  /** Current PM2.5 concentration in µg/m³. */
  readonly pm25: number;
  /** Current PM10 concentration in µg/m³. */
  readonly pm10: number;
  /** Current nitrogen dioxide concentration in µg/m³. */
  readonly no2: number;
  /** Current sulphur dioxide concentration in µg/m³. */
  readonly so2: number;
  /** Current ground-level ozone concentration in µg/m³. */
  readonly o3: number;
  /** Current carbon monoxide concentration in µg/m³. */
  readonly co: number;
  /** Timestamp label or mode marker (`"Baseline"`, `"Simulated Mode"`, or time). */
  readonly updatedAt: string;
  /** Sampled diurnal AQI and PM2.5 trend curve. */
  readonly trend: readonly HourlyTrendPoint[];
}

/** US-EPA AQI band paired with CAQM GRAP equivalent guidance and UI styling classes. */
export interface AQIBand {
  /** Inclusive upper US-EPA AQI threshold for this band. */
  readonly max: number;
  /** Short human-readable severity status. */
  readonly status: string;
  /** Equivalent CAQM GRAP advisory stage label. */
  readonly grap: string;
  /** Recommended mask guidance for outdoor exposure. */
  readonly mask: string;
  /** Recommended outdoor exercise guidance. */
  readonly exercise: string;
  /** Recommended residential ventilation guidance. */
  readonly windows: string;
  /** Compact walk verdict pill text. */
  readonly walkVerdict: string;
  /** Compact school/child verdict pill text. */
  readonly schoolVerdict: string;
  /** Compact window airing verdict pill text. */
  readonly windowsVerdict: string;
  /** Tailwind utility classes for verdict pill badges. */
  readonly verdictPillClass: string;
  /** Tailwind text color class for severity readouts. */
  readonly textColor: string;
  /** Tailwind utility classes for status badges. */
  readonly badgeClass: string;
  /** Tailwind background class for AQI progress bars. */
  readonly barColor: string;
}

/** Diurnal trend slot tagged with whether it represents the safest or peak smog window. */
export interface ClassifiedTrendSlot {
  /** Underlying hourly trend sample. */
  readonly point: HourlyTrendPoint;
  /** True when this slot represents the cleanest ventilation window. */
  readonly isSafe: boolean;
  /** True when this slot represents peak smog concentration. */
  readonly isPeak: boolean;
}
