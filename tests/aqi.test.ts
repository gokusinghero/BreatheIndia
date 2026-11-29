import { describe, expect, it } from "vitest";
import { AQI_BANDS, classifyTrendSlots, getAQICategory, pm25ToCigarettes } from "../src/constants/aqiBands";
import { PURIFIER_BENCHMARK, WHO_BAR_SCALES, WHO_THRESHOLDS, compute3YrTco, computeDiy3YrSavings } from "../src/constants/scientific";
import { DEFAULT_CITY, POPULAR_CITIES, inferLocationProfile } from "../src/data/cities";

describe("AQI Bands, Purifier TCO & City Profiles", () => {
  it("classifies boundary US-AQI scores accurately across all 5 GRAP bands", () => {
    expect(getAQICategory(-5).status).toBe("Good");
    expect(getAQICategory(50).status).toBe("Good");
    expect(getAQICategory(100).status).toBe("Moderate");
    expect(getAQICategory(200).status).toBe("Poor (Sensitive)");
    expect(getAQICategory(300).status).toBe("Very Unhealthy");
    expect(getAQICategory(450).status).toBe("Severe / Hazardous");
    expect(getAQICategory(NaN).status).toBe("Good");
    expect(AQI_BANDS).toHaveLength(5);
    expect(getAQICategory(150).grap).toContain("CAQM GRAP");
  });

  it("computes Berkeley Earth cigarette equivalence safely", () => {
    expect(pm25ToCigarettes(0)).toBe(0);
    expect(pm25ToCigarettes(-10)).toBe(0);
    expect(pm25ToCigarettes(22)).toBe(1);
    expect(pm25ToCigarettes(110)).toBe(5);
    expect(pm25ToCigarettes(NaN)).toBe(0);
  });

  it("computes unified 3-year purifier TCO savings and exposes O3/CO WHO scales", () => {
    const diyTco = compute3YrTco({
      initial: PURIFIER_BENCHMARK.DIY_INITIAL_RS,
      annualFilter: PURIFIER_BENCHMARK.DIY_ANNUAL_FILTER_RS,
      watts: PURIFIER_BENCHMARK.DIY_WATTS
    });
    expect(diyTco).toBe(5136);
    expect(computeDiy3YrSavings()).toBe(16924);
    expect(WHO_THRESHOLDS.O3_24H_UG).toBe(100);
    expect(WHO_THRESHOLDS.CO_24H_UG).toBe(4000);
    expect(WHO_BAR_SCALES.O3).toBe(25);
  });

  it("classifies diurnal trend slots consistently and suppresses badges on flat curves", () => {
    const peakPt = { time: "6 AM", aqi: 300, pm25: 170 };
    const safePt = { time: "3 PM", aqi: 120, pm25: 65 };
    const spreadSlots = classifyTrendSlots([peakPt, safePt], safePt, peakPt);
    expect(spreadSlots[0]?.isPeak).toBe(true);
    expect(spreadSlots[1]?.isSafe).toBe(true);

    const flatA = { time: "6 AM", aqi: 150, pm25: 80 };
    const flatB = { time: "3 PM", aqi: 150, pm25: 80 };
    const flatSlots = classifyTrendSlots([flatA, flatB], flatA, flatA);
    expect(flatSlots.every((slot) => !slot.isSafe && !slot.isPeak)).toBe(true);
  });

  it("infers traffic, indo-gangetic, and urban location profiles when city lacks explicit tips", () => {
    expect(inferLocationProfile(DEFAULT_CITY, { aqi: 200 }).smogDrivers).toContain("thermal inversion");

    const traffic = inferLocationProfile({ name: "TestCorridor", lat: 13 }, { no2: 55, pm25: 30, pm10: 100 });
    expect(traffic.regionType).toBe("traffic");

    const gangetic = inferLocationProfile({ name: "NorthTown", lat: 28 }, { no2: 15, pm25: 80, pm10: 100 });
    expect(gangetic.regionType).toBe("indo-gangetic");

    const fallback = inferLocationProfile({ name: "SouthTown", lat: 11 }, { no2: 10, pm25: 30, pm10: 100 });
    expect(fallback.regionType).toBe("urban");
    expect(inferLocationProfile(null, null).regionType).toBe("urban");
    expect(
      inferLocationProfile({ name: "Custom", smogDrivers: "Dust", localTip: "Wear N95" }, null).regionType
    ).toBe("urban");
    expect(POPULAR_CITIES.length).toBeGreaterThanOrEqual(10);
  });
});
