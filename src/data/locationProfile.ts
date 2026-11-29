/**
 * Atmospheric smog driver inference from city metadata or pollutant ratios.
 */

import type { AirData, City, LocationProfile } from "../types/telemetry";

const NO2_TRAFFIC_THRESHOLD = 40;
const PM_COMBUSTION_RATIO = 0.65;
const INDO_GANGETIC_MIN_LAT = 24;

/**
 * Infer atmospheric smog drivers and practical mitigation guidance from city metadata or pollutant ratios.
 *
 * @param city - Partial city profile containing optional regional metadata and coordinates.
 * @param airData - Partial ambient telemetry containing pollutant concentrations.
 * @returns Inferred location smog profile and mitigation tip.
 */
export function inferLocationProfile(
  city: Partial<City> | null | undefined,
  airData: Partial<AirData> | null | undefined
): LocationProfile {
  if (city?.smogDrivers && city.localTip) {
    return { smogDrivers: city.smogDrivers, localTip: city.localTip, regionType: city.regionType ?? "urban" };
  }
  const pm25 = Number(airData?.pm25 ?? 0);
  const pm10 = Number(airData?.pm10 ?? 1);
  const no2 = Number(airData?.no2 ?? 0);
  const lat = Number(city?.lat ?? 0);
  const pmRatio = pm25 / Math.max(1, pm10);

  if (no2 > NO2_TRAFFIC_THRESHOLD) {
    return {
      smogDrivers: "High vehicular NO₂ exhaust + urban traffic corridor buildup",
      localTip: "Avoid roadside exercise during rush hours; switch AC/car vents to internal recirculation.",
      regionType: "traffic"
    };
  }
  if (pmRatio > PM_COMBUSTION_RATIO || lat > INDO_GANGETIC_MIN_LAT) {
    return {
      smogDrivers: "Fine combustion PM2.5 + winter nocturnal thermal inversion",
      localTip: "Keep doors sealed until midday solar warming breaks the ground inversion lid (12–3 PM).",
      regionType: "indo-gangetic"
    };
  }
  return {
    smogDrivers: "Mixed urban road dust + morning boundary-layer stagnation",
    localTip: "Ventilate briefly during peak sunlight and prefer damp mopping indoors.",
    regionType: "urban"
  };
}
