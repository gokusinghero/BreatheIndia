import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POPULAR_CITIES } from "../src/data/cities.js";
import { DEFAULT_LIFESTYLE } from "../src/data/lifestyleData.js";
import {
  clearAirQualityCache,
  fetchLiveAirQuality,
  searchCitiesAPI
} from "../src/services/airQualityApi.js";
import {
  buildOfflineAtmosphericReply,
  callGeminiModels,
  detectGenWidgetIntent,
  synthesizeCustomActionPlan
} from "../src/services/geminiApi.js";
import { getAQICategory } from "../src/utils/aqi.js";
import { buildDailyRoutineBlocks, computePersonalMetrics, computeRoomAchStats, computeRwaMetrics } from "../src/utils/metrics.js";
import { RateLimiter } from "../src/utils/security.js";

describe("airQualityApi", () => {
  beforeEach(() => {
    clearAirQualityCache();
  });

  afterEach(() => {
    clearAirQualityCache();
    vi.restoreAllMocks();
  });

  it("rejects out-of-range coordinates before fetching", async () => {
    await expect(fetchLiveAirQuality(999, 77)).rejects.toThrow("Invalid coordinates");
  });

  it("preserves zero AQI values, parses 24h hourly trend, and handles HTTP errors", async () => {
    const times = Array.from({ length: 24 }, (_, i) => `2026-11-27T${String(i).padStart(2, "0")}:00`);
    const usAqi = Array.from({ length: 24 }, (_, i) => 100 + i * 5);
    const pm25 = Array.from({ length: 24 }, (_, i) => 50 + i * 2);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        current: { us_aqi: 0, pm2_5: 0, pm10: 10, nitrogen_dioxide: 5, sulphur_dioxide: 2, ozone: 15, carbon_monoxide: 100 },
        hourly: { time: times, us_aqi: usAqi, pm2_5: pm25 }
      })
    });

    const air = await fetchLiveAirQuality(28.6, 77.2);
    expect(air.aqi).toBe(0);
    expect(air.pm25).toBe(0);
    expect(air.trend).toHaveLength(6);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({ ok: false, status: 503 });
    await expect(fetchLiveAirQuality(28.6, 77.2, { bypassCache: true })).rejects.toThrow("HTTP 503");
  });

  it("sanitizes city search results, skips short queries, and enforces rate limit", async () => {
    expect(await searchCitiesAPI("a")).toEqual([]);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        results: [
          { name: "Kanpur<script>", admin1: "UP", country: "India", latitude: 26.45, longitude: 80.33 },
          { name: "BadCoords", latitude: 999, longitude: 80 }
        ]
      })
    });

    const limiter = new RateLimiter({ maxRequests: 1, windowMs: 60000, cooldownMs: 0 });
    const cities = await searchCitiesAPI("Kanpur", { rateLimiter: limiter });
    expect(cities).toHaveLength(1);
    expect(cities[0].name).toBe("Kanpurscript");

    await expect(searchCitiesAPI("Delhi", { rateLimiter: limiter })).rejects.toThrow(/rate limit/i);
  });

  it("handles AbortSignal in fetchWithTimeout and rejects non-JSON content-type", async () => {
    const controller = new AbortController();
    vi.spyOn(globalThis, "fetch").mockImplementationOnce((_url, init) => {
      expect(init.signal.aborted).toBe(true);
      return Promise.reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
    });
    controller.abort();
    await expect(fetchLiveAirQuality(28.6, 77.2, { signal: controller.signal })).rejects.toThrow("Aborted");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ "content-type": "text/html" }),
      json: async () => ({})
    });
    await expect(fetchLiveAirQuality(28.6, 77.2)).rejects.toThrow("non-JSON");

    const searchLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60000, cooldownMs: 0 });
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({ ok: false, status: 502 });
    await expect(searchCitiesAPI("Mumbai", { rateLimiter: searchLimiter })).rejects.toThrow("HTTP 502");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ "content-type": "text/plain" }),
      json: async () => ({})
    });
    await expect(searchCitiesAPI("Mumbai", { rateLimiter: searchLimiter })).rejects.toThrow("non-JSON");
  });

  it("caches air quality responses by rounded coordinates and clears on clearAirQualityCache", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({
        current: { us_aqi: 185, pm2_5: 95 },
        hourly: { time: [], us_aqi: [] }
      })
    });

    const first = await fetchLiveAirQuality(28.613, 77.209);
    const second = await fetchLiveAirQuality(28.614, 77.208);
    expect(first.aqi).toBe(185);
    expect(second).toBe(first);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    clearAirQualityCache();
    await fetchLiveAirQuality(28.613, 77.209);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe("geminiApi & offline atmospheric engine", () => {
  beforeEach(() => {
    clearAirQualityCache();
  });

  afterEach(() => {
    clearAirQualityCache();
    vi.restoreAllMocks();
  });

  it("sends API key in x-goog-api-key header, falls back to secondary model, and sanitizes output", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: "<b>Seal doors</b> and save 12 mg PM2.5." }] } }]
        })
      });

    const limiter = new RateLimiter({ maxRequests: 5, windowMs: 60000, cooldownMs: 0 });
    const result = await callGeminiModels(
      "AIzaTestKey123456",
      "City: Delhi",
      "User: Hi",
      "How to protect kids?",
      { rateLimiter: limiter }
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [calledUrl, calledOpts] = fetchMock.mock.calls[1];
    expect(calledUrl).toContain("gemini-2.0-flash");
    expect(calledUrl).not.toContain("AIzaTestKey123456");
    expect(calledOpts.headers["x-goog-api-key"]).toBe("AIzaTestKey123456");
    expect(JSON.parse(calledOpts.body).generationConfig.maxOutputTokens).toBe(1024);
    expect(result.text).toBe("Seal doors and save 12 mg PM2.5.");
  });

  it("rejects malformed keys and enforces rate limit", async () => {
    const bad = await callGeminiModels("bad\nkey", "ctx", "", "hi");
    expect(bad.errorStatus).toBe(400);

    const limiter = new RateLimiter({ maxRequests: 0, windowMs: 60000, cooldownMs: 0 });
    const res = await callGeminiModels("AIzaTestKey123456", "ctx", "", "hi", { rateLimiter: limiter });
    expect(res.rateLimited).toBe(true);
    expect(res.errorStatus).toBe(429);

    const abortController = new AbortController();
    abortController.abort();
    const aborted = await callGeminiModels("AIzaTestKey123456", "ctx", "", "hi", {
      signal: abortController.signal
    });
    expect(aborted.aborted).toBe(true);
  });

  it("synthesizes live JSON action plan and falls back cleanly on malformed JSON", async () => {
    const air = { aqi: 260, pm25: 140, pm10: 200, no2: 40, trend: [{ time: "6 AM", aqi: 280, pm25: 150 }] };
    const metrics = computePersonalMetrics(air, DEFAULT_LIFESTYLE, {}, [], {});
    const params = {
      city: POPULAR_CITIES[0],
      effectiveAirData: air,
      aqiCategory: getAQICategory(air.aqi),
      lifestyle: DEFAULT_LIFESTYLE,
      routineBlocks: buildDailyRoutineBlocks(POPULAR_CITIES[0], air, DEFAULT_LIFESTYLE, "12:30 PM – 3:00 PM"),
      safestWindowLabel: "12:30 PM – 3:00 PM",
      roomSqFt: 150,
      roomAchStats: computeRoomAchStats(150),
      metrics,
      societyName: "Greenwood RWA"
    };

    const limiter = new RateLimiter({ maxRequests: 5, windowMs: 60000, cooldownMs: 0 });
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                headline: "Live Delhi Plan",
                routine: "Stay inside 6-9 AM",
                indoorHack: "Run DIY HEPA",
                ecoSwap: "Take Metro",
                directImpact: "Avoids 1.2 mg/day"
              })
            }]
          }
        }]
      })
    });
    const livePlan = await synthesizeCustomActionPlan(params, "AIzaTestKey123456", { rateLimiter: limiter });
    expect(livePlan.headline).toBe("Live Delhi Plan");
    expect(livePlan.source).toContain("Live");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: "not-valid-json" }] } }] })
    });
    const fallbackPlan = await synthesizeCustomActionPlan(params, "AIzaTestKey123456", { rateLimiter: limiter });
    expect(fallbackPlan.source).toBe("BreatheSafe India Atmospheric Engine");
  });

  it("detects GenUI widget intents and builds tailored offline replies across topics", () => {
    expect(detectGenWidgetIntent("kid school bus")).toBe("pediatric");
    expect(detectGenWidgetIntent("diy purifier cost")).toBe("purifier");
    expect(detectGenWidgetIntent("best window ventilation time")).toBe("diurnal");
    expect(detectGenWidgetIntent("senior asthma wheeze")).toBe("asthma");
    expect(detectGenWidgetIntent("rwa guard heater")).toBe("rwa");
    expect(detectGenWidgetIntent("hello")).toBeNull();

    const air = { aqi: 260, pm25: 140, pm10: 200, no2: 40 };
    const baseArgs = {
      city: POPULAR_CITIES[0],
      effectiveAirData: air,
      aqiCategory: getAQICategory(air.aqi),
      metrics: computePersonalMetrics(air, DEFAULT_LIFESTYLE, {}, [], {}),
      lifestyle: DEFAULT_LIFESTYLE,
      adoptedSwaps: ["commute_metro"],
      safestWindowLabel: "12:30 PM – 3:00 PM",
      safestPoint: { time: "3 PM", aqi: 140 },
      peakPoint: { time: "6 AM", aqi: 310 },
      roomSqFt: 150,
      roomAchStats: computeRoomAchStats(150),
      societyName: "Greenwood RWA",
      flatCount: 60,
      rwaMetrics: computeRwaMetrics(60, { guardHeaters: true }, 40, 50)
    };

    expect(buildOfflineAtmosphericReply({ ...baseArgs, userMsg: "daily routine" })).toContain("exposure");
    expect(buildOfflineAtmosphericReply({ ...baseArgs, userMsg: "mask advice" })).toContain("N95");
    expect(buildOfflineAtmosphericReply({ ...baseArgs, userMsg: "morning walk" })).toContain("Skip outdoor");
    expect(buildOfflineAtmosphericReply({ ...baseArgs, userMsg: "diy purifier" })).toContain("DIY Box-Fan");
    expect(buildOfflineAtmosphericReply({ ...baseArgs, userMsg: "school kids" })).toContain("Children breathe");
    expect(buildOfflineAtmosphericReply({ ...baseArgs, userMsg: "society rwa" })).toContain("Greenwood RWA");
    expect(buildOfflineAtmosphericReply({ ...baseArgs, userMsg: "cooking swaps" })).toContain("tadka");
    expect(buildOfflineAtmosphericReply({ ...baseArgs, userMsg: "general summary" })).toContain("Delhi NCR");
  });

  it("callGeminiModels with empty candidates array throws or returns falsy text", async () => {
    const limiter = new RateLimiter({ maxRequests: 5, windowMs: 60000, cooldownMs: 0 });
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({ candidates: [] })
    });
    const result = await callGeminiModels("AIzaTestKey123456", "ctx", "", "hi", { rateLimiter: limiter });
    // Should either return error or falsy text
    expect(!result.text || result.errorStatus).toBeTruthy();
  });

  it("fetchLiveAirQuality handles response with fewer than 22 hourly entries gracefully", async () => {
    const shortTimes = ["2026-11-27T06:00", "2026-11-27T09:00", "2026-11-27T12:00"];
    const shortAqi = [120, 100, 80];
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        current: { us_aqi: 100, pm2_5: 50, pm10: 80, nitrogen_dioxide: 20, sulphur_dioxide: 5, ozone: 20, carbon_monoxide: 300 },
        hourly: { time: shortTimes, us_aqi: shortAqi }
      })
    });
    const air = await fetchLiveAirQuality(28.6, 77.2);
    expect(air.aqi).toBe(100);
    expect(Array.isArray(air.trend)).toBe(true);
    expect(air.trend.length).toBeGreaterThan(0);
  });

  it("requests &timezone=auto in Open-Meteo URL and aborts on fetchWithTimeout timeout", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        current: { us_aqi: 120, pm2_5: 60 },
        hourly: { time: [], us_aqi: [] }
      })
    });
    await fetchLiveAirQuality(28.6, 77.2);
    expect(fetchSpy.mock.calls[0][0]).toContain("timezone=auto");

    vi.useFakeTimers();
    try {
      vi.spyOn(globalThis, "fetch").mockImplementationOnce((_url, init) => {
        return new Promise((_resolve, reject) => {
          init.signal.addEventListener("abort", () => {
            reject(Object.assign(new Error("Timed out"), { name: "AbortError" }));
          });
        });
      });

      const pending = fetchLiveAirQuality(28.6, 77.2, { bypassCache: true });
      const assertion = expect(pending).rejects.toThrow("Timed out");
      await vi.advanceTimersByTimeAsync(10000);
      await assertion;
    } finally {
      vi.useRealTimers();
    }
  });

  it("parses markdown-fenced JSON in synthesizeCustomActionPlan", async () => {
    const air = { aqi: 260, pm25: 140, pm10: 200, no2: 40, trend: [{ time: "6 AM", aqi: 280, pm25: 150 }] };
    const metrics = computePersonalMetrics(air, DEFAULT_LIFESTYLE, {}, [], {});
    const params = {
      city: POPULAR_CITIES[0],
      effectiveAirData: air,
      aqiCategory: getAQICategory(air.aqi),
      lifestyle: DEFAULT_LIFESTYLE,
      routineBlocks: buildDailyRoutineBlocks(POPULAR_CITIES[0], air, DEFAULT_LIFESTYLE, "12:30 PM – 3:00 PM"),
      safestWindowLabel: "12:30 PM – 3:00 PM",
      roomSqFt: 150,
      roomAchStats: computeRoomAchStats(150),
      metrics,
      societyName: "Greenwood RWA"
    };

    const limiter = new RateLimiter({ maxRequests: 5, windowMs: 60000, cooldownMs: 0 });
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        candidates: [{
          content: {
            parts: [{
              text: "```json\n" + JSON.stringify({
                headline: "Fenced Delhi Plan",
                routine: "Seal 6-9 AM",
                indoorHack: "Run HEPA",
                ecoSwap: "Metro",
                directImpact: "Saves 2 mg/day"
              }) + "\n```"
            }]
          }
        }]
      })
    });

    const plan = await synthesizeCustomActionPlan(params, "AIzaTestKey123456", { rateLimiter: limiter });
    expect(plan.headline).toBe("Fenced Delhi Plan");
    expect(plan.source).toContain("Live");
  });
});
