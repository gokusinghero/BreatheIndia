import { describe, expect, it } from "vitest";
import { SCIENTIFIC_CONSTANTS } from "../src/constants/scientific";
import { DEFAULT_CITY, inferLocationProfile } from "../src/data/cities";
import { DEFAULT_INDOOR_ACTIONS, DEFAULT_LIFESTYLE, INITIAL_AIR_DATA } from "../src/data/defaults";
import type { LifestyleProfile } from "../src/types/household";
import { clampBoundedNumber, computeDailyExposure } from "../src/utils/exposureMath";
import { computePersonalMetrics, computeRoomAchStats } from "../src/utils/metrics";
import { buildDailyRoutineBlocks } from "../src/utils/routineBuilder";
import { computeDiurnalExtremes, computeSimulatedAirData } from "../src/utils/telemetrySim";

describe("Exposure Metrics & Room ACH Engine", () => {
  it("computes unshielded vs protected indoor AQI and Berkeley Earth cigarettes", () => {
    const metrics = computePersonalMetrics(
      INITIAL_AIR_DATA,
      DEFAULT_LIFESTYLE,
      DEFAULT_INDOOR_ACTIONS,
      ["wet_pocha", "cooking_induction"],
      { morning_lockdown: true }
    );
    expect(metrics.outdoorCigarettes).toBe(7.5);
    expect(metrics.unshieldedIndoorAQI).toBeGreaterThan(metrics.protectedIndoorAQI);
    expect(metrics.exposureDropPct).toBeGreaterThan(0);
    expect(metrics.familyPm25AvoidedMgDay).toBeGreaterThan(0);
  });

  it("never inflates unshielded indoor AQI to 40 when outdoor AQI is Good", () => {
    const cleanAir = { ...INITIAL_AIR_DATA, aqi: 10, pm25: 5 };
    const cleanHome = { ...DEFAULT_LIFESTYLE, burnsIncense: false, cookingStyle: "induction_chimney" as const, homeType: "high_rise" as const };
    const metrics = computePersonalMetrics(cleanAir, cleanHome, DEFAULT_INDOOR_ACTIONS);
    expect(metrics.unshieldedIndoorAQI).toBeLessThan(30);
    expect(metrics.protectedIndoorAQI).toBeLessThanOrEqual(metrics.unshieldedIndoorAQI);
  });

  it("clamps zero values cleanly to MIN_* and forces WFH commuteKm and metro CO2 savings to 0", () => {
    const zeroNonWfh = { ...DEFAULT_LIFESTYLE, commuteKm: 0, familySize: 0 };
    const dailyNonWfh = computeDailyExposure(
      INITIAL_AIR_DATA,
      zeroNonWfh,
      { id: "auto_bus", label: "Auto", mult: 1.25, note: "" },
      { unshieldedPM25: 100, protectedPM25: 50 },
      [],
      {}
    );
    expect(dailyNonWfh.commuteKm).toBe(SCIENTIFIC_CONSTANTS.MIN_COMMUTE_KM);
    expect(computeRoomAchStats(0)).toEqual(computeRoomAchStats(SCIENTIFIC_CONSTANTS.MIN_ROOM_SQFT));

    const wfhProfile = { ...DEFAULT_LIFESTYLE, commuteMode: "wfh" as const, commuteKm: 30 };
    const dailyWfh = computeDailyExposure(
      INITIAL_AIR_DATA,
      wfhProfile,
      { id: "wfh", label: "Work From Home", mult: 0.58, note: "" },
      { unshieldedPM25: 100, protectedPM25: 50 },
      ["commute_metro"],
      {}
    );
    expect(dailyWfh.commuteKm).toBe(0);

    const wfhMetrics = computePersonalMetrics(INITIAL_AIR_DATA, wfhProfile, DEFAULT_INDOOR_ACTIONS, ["commute_metro"]);
    expect(wfhMetrics.totalCo2SavedMonth).toBe(0);
  });

  it("factors household vulnerabilities and commute distance into avoided dose", () => {
    const lowVuln = { ...DEFAULT_LIFESTYLE, hasKids: false, hasSeniors: false, hasAsthma: false, commuteKm: 2 };
    const highVuln = { ...DEFAULT_LIFESTYLE, hasKids: true, hasSeniors: true, hasAsthma: true, commuteKm: 40 };
    const mLow = computePersonalMetrics(INITIAL_AIR_DATA, lowVuln, DEFAULT_INDOOR_ACTIONS);
    const mHigh = computePersonalMetrics(INITIAL_AIR_DATA, highVuln, DEFAULT_INDOOR_ACTIONS);
    expect(mHigh.vulnerabilityWeight).toBeGreaterThan(mLow.vulnerabilityWeight);
    expect(mHigh.baselineDailyPM25).toBeGreaterThan(mLow.baselineDailyPM25);
  });

  it("scales room ACH and clean-down cycle minutes inversely with bedroom area", () => {
    const small = computeRoomAchStats(100);
    const large = computeRoomAchStats(350);
    expect(small.ach).toBeGreaterThan(large.ach);
    expect(small.cleanCycleMins).toBeLessThan(large.cleanCycleMins);
  });

  it("handles zero and non-finite inputs in simulator scaling and empty diurnal trends", () => {
    const zeroSim = computeSimulatedAirData(INITIAL_AIR_DATA, 0);
    expect(zeroSim.aqi).toBe(0);
    expect(zeroSim.trend.every((pt) => pt.aqi === 0 && pt.pm25 === 0)).toBe(true);

    const fallbackSim = computeSimulatedAirData({ ...INITIAL_AIR_DATA, aqi: 0 }, NaN);
    expect(fallbackSim.aqi).toBe(320);
    expect(computeDiurnalExtremes([]).safestPoint.time).toBe("3 PM");
  });

  it("builds 5 daily routine blocks tailored to metro vs two-wheeler commute", () => {
    const twoWheelerBlocks = buildDailyRoutineBlocks(DEFAULT_CITY, INITIAL_AIR_DATA, { ...DEFAULT_LIFESTYLE, commuteMode: "two_wheeler" }, "1–3 PM");
    const metroBlocks = buildDailyRoutineBlocks(DEFAULT_CITY, { ...INITIAL_AIR_DATA, aqi: 85 }, { ...DEFAULT_LIFESTYLE, hasKids: false, commuteMode: "metro_car", cookingStyle: "induction_chimney", homeType: "high_rise" }, "1–3 PM");
    expect(twoWheelerBlocks).toHaveLength(5);
    expect(twoWheelerBlocks[1]?.action).toMatch(/Metro|N95/i);
    expect(metroBlocks[1]?.directImpact).toContain("-65%");
  });

  it("handles default args, unknown home/commute fallbacks, clamp edge inputs, low baseline floor, and inferLocationProfile branches", () => {
    const defaultsMetrics = computePersonalMetrics(INITIAL_AIR_DATA, DEFAULT_LIFESTYLE);
    expect(defaultsMetrics.exposureDropPct).toBeGreaterThanOrEqual(0);

    const unknownProfile: LifestyleProfile = {
      ...DEFAULT_LIFESTYLE,
      homeType: "unknown_home" as LifestyleProfile["homeType"],
      commuteMode: "unknown_commute" as LifestyleProfile["commuteMode"]
    };
    const fallbackMetrics = computePersonalMetrics(INITIAL_AIR_DATA, unknownProfile);
    expect(fallbackMetrics.homeObj.id).toBe("ground_roadside");
    expect(fallbackMetrics.commuteObj.id).toBe("auto_bus");

    expect(clampBoundedNumber(null, 42, 1, 100)).toBe(42);
    expect(clampBoundedNumber(undefined, 42, 1, 100)).toBe(42);
    expect(clampBoundedNumber("", 42, 1, 100)).toBe(42);
    expect(clampBoundedNumber(Infinity, 42, 1, 100)).toBe(42);

    const lowDaily = computeDailyExposure(
      { ...INITIAL_AIR_DATA, aqi: 8, pm25: 4 },
      { ...DEFAULT_LIFESTYLE, commuteMode: "wfh" },
      { id: "wfh", label: "Work From Home", mult: 0.58, note: "" },
      { unshieldedPM25: 10, protectedPM25: 1 },
      [],
      { morning_lockdown: true, solar_ventilation: true }
    );
    expect(lowDaily.baselineDailyPM25).toBeLessThan(24);
    expect(lowDaily.protectedDailyPM25).toBe(Math.round(lowDaily.baselineDailyPM25 * SCIENTIFIC_CONSTANTS.PROTECTED_DAILY_FLOOR_RATIO));

    const zeroDaily = computeDailyExposure(
      { ...INITIAL_AIR_DATA, aqi: 0, pm25: 0 },
      { ...DEFAULT_LIFESTYLE, commuteMode: "wfh" },
      { id: "wfh", label: "Work From Home", mult: 0.58, note: "" },
      { unshieldedPM25: 0, protectedPM25: 0 },
      [],
      {}
    );
    expect(zeroDaily.baselineDailyPM25).toBe(0);
    expect(zeroDaily.protectedDailyPM25).toBe(0);

    expect(inferLocationProfile({ lat: 12.97 }, { pm25: 20, pm10: 60, no2: 55 }).regionType).toBe("traffic");
    expect(inferLocationProfile({ lat: 12.97 }, { pm25: 80, pm10: 100, no2: 10 }).regionType).toBe("indo-gangetic");
    expect(inferLocationProfile({ lat: 12.97 }, { pm25: 20, pm10: 100, no2: 10 }).regionType).toBe("urban");
    expect(inferLocationProfile(null, null).regionType).toBe("urban");
  });
});
