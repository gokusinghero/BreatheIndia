/**
 * Browser Geolocation lookup hook with stale-callback cancellation.
 */

import { useCallback, useRef, useState } from "react";
import type { City } from "../types/telemetry";
import { validateCoordinates } from "../utils/security";

const GPS_TIMEOUT_MS = 10000;
const GPS_MAX_AGE_MS = 60000;

/** Return contract of `useGpsLocation`. */
export interface GpsLocationState {
  /** True while waiting for browser geolocation coordinates. */
  readonly gpsLoading: boolean;
  /** Invalidate any in-flight geolocation callback so stale results are ignored. */
  readonly cancelPendingGps: () => void;
  /** Request browser geolocation coordinates and sync the resolved station. */
  readonly handleDetectGPS: () => void;
}

/**
 * Manage browser GPS coordinate lookup while ignoring stale callbacks after manual city switches or resets.
 *
 * @param onCityResolved - Callback invoked with the resolved GPS station profile.
 * @param showToast - Callback used to display transient status toast notifications.
 * @returns GPS loading flag and cancellation/trigger handlers.
 */
export function useGpsLocation(
  onCityResolved: (city: City) => void,
  showToast: (msg: string) => void
): GpsLocationState {
  const [gpsLoading, setGpsLoading] = useState(false);
  const gpsRequestIdRef = useRef(0);

  const cancelPendingGps = useCallback((): void => {
    gpsRequestIdRef.current += 1;
    setGpsLoading(false);
  }, []);

  const handleDetectGPS = useCallback((): void => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast("GPS unavailable on this device. Use Search City instead.");
      return;
    }
    const requestId = ++gpsRequestIdRef.current;
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (requestId !== gpsRequestIdRef.current) return;
        setGpsLoading(false);
        const coords = validateCoordinates(pos.coords?.latitude, pos.coords?.longitude);
        if (!coords.valid || coords.lat === null || coords.lon === null) {
          showToast("Received invalid GPS coordinates; select a city manually.");
          return;
        }
        onCityResolved({
          name: `My Location (${coords.lat.toFixed(2)}, ${coords.lon.toFixed(2)})`,
          state: "GPS Telemetry",
          lat: +coords.lat.toFixed(4),
          lon: +coords.lon.toFixed(4)
        });
        showToast("Synced local GPS atmospheric station");
      },
      () => {
        if (requestId !== gpsRequestIdRef.current) return;
        setGpsLoading(false);
        showToast("Location permission denied. Select a city from search.");
      },
      { timeout: GPS_TIMEOUT_MS, maximumAge: GPS_MAX_AGE_MS }
    );
  }, [onCityResolved, showToast]);

  return { gpsLoading, cancelPendingGps, handleDetectGPS };
}
