/**
 * Public state and action interface plus abort-linking helpers for `useAirTelemetry`.
 */

import type React from "react";
import type { AQIBand, AirData, City, HourlyTrendPoint, LocationProfile } from "../types/telemetry";

/** State and actions exposed by `useAirTelemetry`. */
export interface AirTelemetryState {
  /** Currently selected monitoring city or GPS telemetry station. */
  readonly city: City;
  /** Latest fetched or baseline ambient air quality telemetry snapshot. */
  readonly airData: AirData;
  /** True while station telemetry or GPS coordinates are loading. */
  readonly loading: boolean;
  /** Sanitized telemetry fallback notice when live fetch fails, or `null`. */
  readonly errorMsg: string | null;
  /** Whether the interactive AQI stress-test simulator is active. */
  readonly isSimulatingAQI: boolean;
  /** Toggle interactive AQI stress-test simulation mode. */
  readonly setIsSimulatingAQI: React.Dispatch<React.SetStateAction<boolean>>;
  /** Current user-selected simulated AQI value. */
  readonly simulatedAQI: number;
  /** Update the target simulated AQI slider value. */
  readonly setSimulatedAQI: React.Dispatch<React.SetStateAction<number>>;
  /** Active telemetry snapshot (simulated when simulator is enabled, otherwise live/baseline). */
  readonly effectiveAirData: AirData;
  /** Resolved US-EPA AQI band and CAQM GRAP equivalent verdicts. */
  readonly aqiCategory: AQIBand;
  /** Inferred regional smog drivers and local mitigation tip. */
  readonly locationProfile: LocationProfile;
  /** Diurnal trend point with the highest ambient AQI. */
  readonly peakPoint: HourlyTrendPoint;
  /** Diurnal trend point with the lowest ambient AQI. */
  readonly safestPoint: HourlyTrendPoint;
  /** Formatted safest airing window range label. */
  readonly safestWindowLabel: string;
  /** Fetch live Open-Meteo telemetry for a target city, optionally bypassing cache. */
  readonly syncLiveTelemetry: (
    targetCity: City,
    externalSignal?: AbortSignal,
    bypassCache?: boolean
  ) => Promise<void>;
  /** Force-refresh live telemetry for the active city while bypassing the coordinate cache. */
  readonly handleRefreshTelemetry: () => void;
  /** Switch active station to a newly selected city and clear any pending GPS request. */
  readonly handleSelectCity: (newCity: City) => void;
  /** Trigger browser geolocation lookup to resolve local station coordinates. */
  readonly handleDetectGPS: () => void;
  /** Reset telemetry state, abort in-flight requests, and clear the Open-Meteo cache. */
  readonly resetTelemetry: () => void;
}

/**
 * Forward an optional external AbortSignal to an internal AbortController and return a cleanup callback.
 *
 * @param controller - Internal controller aborted when `externalSignal` fires.
 * @param externalSignal - Optional caller-provided abort signal.
 * @returns Cleanup function removing the listener, or `null` if already aborted.
 */
export function linkExternalAbort(
  controller: AbortController,
  externalSignal?: AbortSignal
): (() => void) | null {
  if (!externalSignal) return () => undefined;
  if (externalSignal.aborted) {
    controller.abort();
    return null;
  }
  const onAbort = (): void => controller.abort();
  externalSignal.addEventListener("abort", onAbort, { once: true });
  return () => externalSignal.removeEventListener("abort", onAbort);
}
