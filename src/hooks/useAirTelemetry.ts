/**
 * Hook managing active Indian city, live Open-Meteo telemetry, GPS lookup,
 * interactive smog simulator, and diurnal peak/safest windows.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAQICategory } from "../constants/aqiBands";
import { STORAGE_PREFIX } from "../constants/scientific";
import { DEFAULT_CITY, inferLocationProfile } from "../data/cities";
import { INITIAL_AIR_DATA } from "../data/defaults";
import { clearAirQualityCache, fetchLiveAirQuality } from "../services/airQualityApi";
import type { AirData, City } from "../types/telemetry";
import { isValidAirData, isValidCity, sanitizeCity } from "../utils/schemas";
import { sanitizeErrorMessage } from "../utils/security";
import { loadStored } from "../utils/storage";
import {
  SIMULATED_DEFAULT_AQI,
  computeDiurnalExtremes,
  computeSimulatedAirData
} from "../utils/telemetrySim";
import { linkExternalAbort, type AirTelemetryState } from "./airTelemetryTypes";
import { useDebouncedStorage } from "./useDebouncedStorage";
import { useGpsLocation } from "./useGpsLocation";

export type { AirTelemetryState } from "./airTelemetryTypes";

const STORAGE_CITY_KEY = `${STORAGE_PREFIX}city`;
const STORAGE_AIR_KEY = `${STORAGE_PREFIX}air_data`;

/**
 * Manage active Indian city, Open-Meteo live telemetry, GPS detection, and smog simulator state.
 *
 * @param showToast - Callback used to display transient status toast notifications.
 * @returns Telemetry state, derived diurnal/GRAP classifications, and station actions.
 */
export function useAirTelemetry(showToast: (msg: string) => void): AirTelemetryState {
  const [city, setCity] = useState<City>(() =>
    sanitizeCity(loadStored(STORAGE_CITY_KEY, DEFAULT_CITY, isValidCity))
  );
  const [airData, setAirData] = useState<AirData>(() =>
    loadStored(STORAGE_AIR_KEY, INITIAL_AIR_DATA, isValidAirData)
  );
  const [stationLoading, setStationLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSimulatingAQI, setIsSimulatingAQI] = useState(false);
  const [simulatedAQI, setSimulatedAQI] = useState(SIMULATED_DEFAULT_AQI);
  const telemetryAbortRef = useRef<AbortController | null>(null);

  useDebouncedStorage(STORAGE_CITY_KEY, city);
  useDebouncedStorage(STORAGE_AIR_KEY, airData);

  const onGpsCityResolved = useCallback((resolvedCity: City): void => {
    setCity(resolvedCity);
    setIsSimulatingAQI(false);
  }, []);
  const { gpsLoading, cancelPendingGps, handleDetectGPS } = useGpsLocation(onGpsCityResolved, showToast);

  const syncLiveTelemetry = useCallback(
    async (targetCity: City, externalSignal?: AbortSignal, bypassCache = false): Promise<void> => {
      telemetryAbortRef.current?.abort();
      const controller = new AbortController();
      telemetryAbortRef.current = controller;
      const unlinkAbort = linkExternalAbort(controller, externalSignal);
      if (!unlinkAbort) return;

      setStationLoading(true);
      setErrorMsg(null);
      try {
        const live = await fetchLiveAirQuality(targetCity.lat, targetCity.lon, {
          signal: controller.signal,
          bypassCache
        });
        if (!controller.signal.aborted) setAirData(live);
      } catch (err) {
        if (!controller.signal.aborted && !(err instanceof Error && err.name === "AbortError")) {
          setErrorMsg(`Showing baseline seasonal telemetry (${sanitizeErrorMessage(err)})`);
        }
      } finally {
        unlinkAbort();
        if (!controller.signal.aborted) setStationLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    void syncLiveTelemetry(city, controller.signal);
    return () => {
      controller.abort();
      telemetryAbortRef.current?.abort();
    };
  }, [city, syncLiveTelemetry]);

  const effectiveAirData = useMemo(
    () => (isSimulatingAQI ? computeSimulatedAirData(airData, simulatedAQI) : airData),
    [airData, isSimulatingAQI, simulatedAQI]
  );
  const aqiCategory = useMemo(() => getAQICategory(effectiveAirData.aqi), [effectiveAirData.aqi]);
  const locationProfile = useMemo(() => inferLocationProfile(city, effectiveAirData), [city, effectiveAirData]);
  const { peakPoint, safestPoint, safestWindowLabel } = useMemo(
    () => computeDiurnalExtremes(effectiveAirData.trend),
    [effectiveAirData.trend]
  );

  const handleSelectCity = useCallback(
    (newCity: City): void => {
      cancelPendingGps();
      setCity(sanitizeCity(newCity));
      setIsSimulatingAQI(false);
      showToast(`Switched location to ${newCity.name}`);
    },
    [cancelPendingGps, showToast]
  );

  const handleRefreshTelemetry = useCallback((): void => {
    void syncLiveTelemetry(city, undefined, true);
  }, [city, syncLiveTelemetry]);

  const resetTelemetry = useCallback((): void => {
    cancelPendingGps();
    telemetryAbortRef.current?.abort();
    clearAirQualityCache();
    setStationLoading(false);
    setErrorMsg(null);
    setCity(DEFAULT_CITY);
    setAirData(INITIAL_AIR_DATA);
    setIsSimulatingAQI(false);
    setSimulatedAQI(SIMULATED_DEFAULT_AQI);
  }, [cancelPendingGps]);

  const loading = stationLoading || gpsLoading;
  return useMemo(
    () => ({
      city, airData, loading, errorMsg, isSimulatingAQI, setIsSimulatingAQI, simulatedAQI,
      setSimulatedAQI, effectiveAirData, aqiCategory, locationProfile, peakPoint, safestPoint,
      safestWindowLabel, syncLiveTelemetry, handleRefreshTelemetry, handleSelectCity, handleDetectGPS, resetTelemetry
    }),
    [
      city, airData, loading, errorMsg, isSimulatingAQI, simulatedAQI, effectiveAirData, aqiCategory,
      locationProfile, peakPoint, safestPoint, safestWindowLabel, syncLiveTelemetry,
      handleRefreshTelemetry, handleSelectCity, handleDetectGPS, resetTelemetry
    ]
  );
}
