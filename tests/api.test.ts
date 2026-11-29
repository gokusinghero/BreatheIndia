import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AIR_QUALITY_CACHE_TTL_MS,
  MAX_CACHE_ENTRIES,
  clearAirQualityCache,
  fetchLiveAirQuality,
  searchCitiesAPI
} from "../src/services/airQualityApi";
import { parseHourLabel, parseOpenMeteoAirData } from "../src/utils/airDataParser";
import { callGeminiModels } from "../src/services/geminiClient";
import { buildAiContextSummary, synthesizeCustomActionPlan } from "../src/services/aiAdvisor";
import { buildLocalActionPlan, buildOfflineAtmosphericReply, detectGenWidgetIntent } from "../src/services/offlineAdvisor";
import { getAQICategory } from "../src/constants/aqiBands";
import { DEFAULT_CITY, inferLocationProfile } from "../src/data/cities";
import { DEFAULT_INDOOR_ACTIONS, DEFAULT_LIFESTYLE, DEFAULT_RWA_PLEDGES, INITIAL_AIR_DATA } from "../src/data/defaults";
import { computePersonalMetrics, computeRoomAchStats } from "../src/utils/metrics";
import { buildDailyRoutineBlocks } from "../src/utils/routineBuilder";
import { computeRwaMetrics } from "../src/utils/rwaMetrics";
import { RateLimiter } from "../src/utils/security";

describe("Open-Meteo Air Quality & Geocoding API Clients", () => {
  beforeEach(() => {
    clearAirQualityCache();
  });

  afterEach(() => {
    clearAirQualityCache();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("validates coordinates, formats ISO hours deterministically, caches up to 50 entries, and checks pre-aborted signals", async () => {
    await expect(fetchLiveAirQuality(999, 77)).rejects.toThrow("Invalid coordinates");
    expect(parseHourLabel("2026-11-29T00:00", 0)).toBe("12 AM");
    expect(parseHourLabel("2026-11-29T06:00", 6)).toBe("6 AM");
    expect(parseHourLabel("2026-11-29T12:00", 12)).toBe("12 PM");
    expect(parseHourLabel("2026-11-29T21:00", 21)).toBe("9 PM");
    expect(parseHourLabel("invalid", 5)).toBe("5:00");

    const ac = new AbortController();
    ac.abort();
    const cacheLimiter = new RateLimiter({ maxRequests: 100, windowMs: 60000 });
    await expect(fetchLiveAirQuality(28.6139, 77.209, { signal: ac.signal, rateLimiter: cacheLimiter })).rejects.toThrow("aborted");

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            current: { us_aqi: 0, pm2_5: 0, pm10: 12, nitrogen_dioxide: 8 },
            hourly: { time: ["2026-11-29T06:00", "2026-11-29T09:00"], us_aqi: [42, 38], pm2_5: [12, 10] }
          }),
          { status: 200, headers: { "content-type": "application/json" } }
        )
      )
    );

    const first = await fetchLiveAirQuality(28.6139, 77.209, { rateLimiter: cacheLimiter });
    expect(first.aqi).toBe(0);
    expect(first.pm25).toBe(0);
    expect(first.trend[0]?.time).toBe("6 AM");
    expect(fetchSpy.mock.calls[0]?.[0]).toContain("timezone=auto");

    const second = await fetchLiveAirQuality(28.6139, 77.209, { rateLimiter: cacheLimiter });
    expect(second).toEqual(first);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Fill cache past MAX_CACHE_ENTRIES (50) and confirm oldest coordinate entry is evicted
    for (let i = 1; i <= MAX_CACHE_ENTRIES; i += 1) {
      await fetchLiveAirQuality(10 + i * 0.1, 75, { bypassCache: true, rateLimiter: cacheLimiter });
    }
    await fetchLiveAirQuality(28.6139, 77.209, { rateLimiter: cacheLimiter });
    expect(fetchSpy).toHaveBeenCalledTimes(MAX_CACHE_ENTRIES + 2);
  });

  it("handles HTTP errors, rate limiting, expired cache, and non-JSON telemetry responses", async () => {
    const strictTelemetryLimiter = new RateLimiter({ maxRequests: 1, windowMs: 60000 });
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ current: { us_aqi: 150 } }), {
        status: 200,
        headers: { "content-type": "application/json" }
      })
    );
    await fetchLiveAirQuality(12.97, 77.59, { rateLimiter: strictTelemetryLimiter });
    await expect(fetchLiveAirQuality(12.97, 77.59, { bypassCache: true, rateLimiter: strictTelemetryLimiter })).rejects.toThrow("Rate limit exceeded");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("upstream error", { status: 503, headers: { "content-type": "text/plain" } })
    );
    await expect(fetchLiveAirQuality(19.07, 72.87, { bypassCache: true })).rejects.toThrow("HTTP 503");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("<html>bad</html>", { status: 200, headers: { "content-type": "text/html" } })
    );
    await expect(fetchLiveAirQuality(19.07, 72.87, { bypassCache: true })).rejects.toThrow("non-JSON");
  });

  it("searches cities safely, drops empty sanitized names, respects pre-aborted signals before limiter, and surfaces rate limit errors", async () => {
    expect(await searchCitiesAPI("a")).toEqual([]);
    const limiter = new RateLimiter({ maxRequests: 1, windowMs: 60000 });
    const ac = new AbortController();
    ac.abort();
    await expect(searchCitiesAPI("Kanpur", { rateLimiter: limiter, signal: ac.signal })).rejects.toThrow("aborted");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            { name: "Kanpur", admin1: "Uttar Pradesh", country: "India", latitude: 26.44, longitude: 80.33 },
            { name: "<>", admin1: "Empty", country: "India", latitude: 26.44, longitude: 80.33 },
            { name: "Invalid", latitude: 999, longitude: 80 }
          ]
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
    const hits = await searchCitiesAPI("Kanpur", { rateLimiter: limiter });
    expect(hits).toHaveLength(1);
    expect(hits[0]?.name).toBe("Kanpur");

    await expect(searchCitiesAPI("Kanpur", { rateLimiter: limiter })).rejects.toThrow("Search rate limit reached");
  });

  it("handles 3-minute cache TTL expiry, bypassCache overwrite, sparse hourly parsing, and missing city fields", async () => {
    vi.useFakeTimers();
    expect(parseHourLabel("2026-11-29T25:00", 4)).toBe("4:00");
    expect(parseOpenMeteoAirData(null).aqi).toBe(160);

    const sparse = parseOpenMeteoAirData({
      current: { us_aqi: 95 },
      hourly: {
        time: ["2026-11-29T00:00", "2026-11-29T01:00", "2026-11-29T02:00", "2026-11-29T03:00"],
        us_aqi: [90, 92, 94, 88]
      }
    });
    expect(sparse.trend).toHaveLength(2);
    expect(sparse.trend[0]?.pm25).toBe(70);

    const emptyTime = parseOpenMeteoAirData({
      current: { us_aqi: 95 },
      hourly: { time: [], us_aqi: [] }
    });
    expect(emptyTime.trend).toEqual(INITIAL_AIR_DATA.trend);

    const limiter = new RateLimiter({ maxRequests: 20, windowMs: 600000 });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ current: { us_aqi: 111, pm2_5: 44 } }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      )
    );

    await fetchLiveAirQuality(28.61, 77.21, { rateLimiter: limiter });
    await fetchLiveAirQuality(28.61, 77.21, { bypassCache: true, rateLimiter: limiter });
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(AIR_QUALITY_CACHE_TTL_MS + 1000);
    // Reading expired coordinate directly deletes stale entry before re-fetching
    await fetchLiveAirQuality(28.61, 77.21, { rateLimiter: limiter });
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    // Another coordinate triggers stale pruning inside writeBoundedCache
    await fetchLiveAirQuality(19.07, 72.87, { rateLimiter: limiter });
    vi.advanceTimersByTime(AIR_QUALITY_CACHE_TTL_MS + 1000);
    await fetchLiveAirQuality(12.97, 77.59, { rateLimiter: limiter });
    expect(fetchSpy).toHaveBeenCalledTimes(5);

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: "not-an-array" }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: [{ name: "Leh", latitude: 34.15, longitude: 77.57 }] }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      );
    expect(await searchCitiesAPI("NoArray", { rateLimiter: limiter })).toEqual([]);
    const minimal = await searchCitiesAPI("Leh", { rateLimiter: limiter });
    expect(minimal[0]).toEqual({ name: "Leh", state: "", country: "", lat: 34.15, lon: 77.57 });
  });
});

describe("Gemini AI Client & Offline Atmospheric Advisor", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const sampleParams = (() => {
    const metrics = computePersonalMetrics(INITIAL_AIR_DATA, DEFAULT_LIFESTYLE, DEFAULT_INDOOR_ACTIONS);
    const rwaMetrics = computeRwaMetrics(120, DEFAULT_RWA_PLEDGES);
    const roomAchStats = computeRoomAchStats(150);
    const routineBlocks = buildDailyRoutineBlocks(DEFAULT_CITY, INITIAL_AIR_DATA, DEFAULT_LIFESTYLE, "3 PM – +2 hrs");
    return {
      city: DEFAULT_CITY,
      effectiveAirData: INITIAL_AIR_DATA,
      aqiCategory: getAQICategory(INITIAL_AIR_DATA.aqi),
      lifestyle: DEFAULT_LIFESTYLE,
      routineBlocks,
      safestWindowLabel: "3 PM – +2 hrs",
      safestPoint: INITIAL_AIR_DATA.trend[3] ?? { time: "3 PM", aqi: 140, pm25: 75 },
      peakPoint: INITIAL_AIR_DATA.trend[0] ?? { time: "6 AM", aqi: 310, pm25: 190 },
      roomSqFt: 150,
      roomAchStats,
      metrics,
      societyName: "Green Acres",
      flatCount: 120,
      rwaMetrics
    };
  })();

  it("detects GenUI widgets and builds offline advice across all intents", () => {
    expect(detectGenWidgetIntent("mask for kids")).toBe("pediatric");
    expect(detectGenWidgetIntent("diy purifier cost")).toBe("purifier");
    expect(detectGenWidgetIntent("ventilation window")).toBe("diurnal");
    expect(detectGenWidgetIntent("senior asthma risk")).toBe("asthma");
    expect(detectGenWidgetIntent("rwa society circular")).toBe("rwa");
    expect(detectGenWidgetIntent("hello")).toBeNull();

    const maskReply = buildOfflineAtmosphericReply({ ...sampleParams, userMsg: "mask", adoptedSwaps: [] });
    expect(maskReply).toContain("N95");
    expect(buildOfflineAtmosphericReply({ ...sampleParams, userMsg: "routine schedule", adoptedSwaps: [] })).toContain("exposure");
    expect(buildOfflineAtmosphericReply({ ...sampleParams, userMsg: "morning walk", adoptedSwaps: [] })).toContain("Skip");
    expect(buildOfflineAtmosphericReply({ ...sampleParams, userMsg: "diy purifier", adoptedSwaps: [] })).toContain("ACH");
    expect(buildOfflineAtmosphericReply({ ...sampleParams, userMsg: "school kids", adoptedSwaps: [] })).toContain("Children");
    expect(buildOfflineAtmosphericReply({ ...sampleParams, userMsg: "society rwa", adoptedSwaps: [] })).toContain("120");
    expect(buildOfflineAtmosphericReply({ ...sampleParams, userMsg: "incense cooking", adoptedSwaps: [] })).toContain("92%");
    expect(buildOfflineAtmosphericReply({ ...sampleParams, userMsg: "general summary", adoptedSwaps: [] })).toContain("Delhi NCR");

    const ctx = buildAiContextSummary({
      ...sampleParams,
      locationProfile: inferLocationProfile(DEFAULT_CITY, INITIAL_AIR_DATA),
      activeHackNames: "EVA Tape",
      activeSwapNames: "Wet Pocha"
    });
    expect(ctx).toContain("Delhi NCR");

    const fallbackCtx = buildAiContextSummary({
      ...sampleParams,
      city: { ...DEFAULT_CITY, name: "" },
      locationProfile: { smogDrivers: "", localTip: "Tip", regionType: "urban" },
      societyName: "",
      activeHackNames: "None",
      activeSwapNames: "None"
    });
    expect(fallbackCtx).toContain("Your City (Urban smog)");
    expect(fallbackCtx).toContain("Our Society");
  });

  it("validates API keys, sends x-goog-api-key header, falls back safely on non-string fields, and respects abort before limiter", async () => {
    expect((await callGeminiModels("", "ctx", "", "hi")).text).toBeNull();
    expect((await callGeminiModels("bad", "ctx", "", "hi")).errorStatus).toBe(400);

    const limiter = new RateLimiter({ maxRequests: 20, windowMs: 60000 });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: '```json\n{"headline":123,"routine":"Stay in","indoorHack":"Run HEPA","ecoSwap":null,"directImpact":"-40% PM2.5"}\n```'
                  }
                ]
              }
            }
          ]
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    const onFallback = vi.fn();
    const livePlan = await synthesizeCustomActionPlan(sampleParams, "AIzaValidTestKey12345", {
      rateLimiter: limiter,
      onFallback
    });
    expect(livePlan.source).toContain("Gemini");
    expect(livePlan.headline).toBe(buildLocalActionPlan(sampleParams).headline);
    expect(livePlan.ecoSwap).toBe(buildLocalActionPlan(sampleParams).ecoSwap);
    const initHeaders = fetchSpy.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(initHeaders["x-goog-api-key"]).toBe("AIzaValidTestKey12345");
    expect(onFallback).not.toHaveBeenCalled();

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("err", { status: 429 }))
      .mockResolvedValueOnce(new Response("err", { status: 500 }));
    const fallbackPlan = await synthesizeCustomActionPlan(sampleParams, "AIzaValidTestKey12345", {
      rateLimiter: limiter,
      onFallback
    });
    expect(fallbackPlan).toEqual(buildLocalActionPlan(sampleParams));
    expect(onFallback).toHaveBeenCalledTimes(1);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }), {
        status: 200,
        headers: { "content-type": "application/json" }
      })
    );
    const partialPlan = await synthesizeCustomActionPlan(sampleParams, "AIzaValidTestKey12345", {
      rateLimiter: limiter,
      onFallback
    });
    expect(partialPlan.source).toBe("BreatheSafe India Atmospheric Engine");
    expect(onFallback).toHaveBeenCalledTimes(2);

    const ac = new AbortController();
    ac.abort();
    const strictLimiter = new RateLimiter({ maxRequests: 1, windowMs: 60000 });
    expect((await callGeminiModels("AIzaValidTestKey12345", "ctx", "", "hi", { signal: ac.signal, rateLimiter: strictLimiter })).aborted).toBe(true);
    expect(strictLimiter.tryAcquire().allowed).toBe(true);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{bad json" }] } }] }), {
        status: 200,
        headers: { "content-type": "application/json" }
      })
    );
    const badJsonPlan = await synthesizeCustomActionPlan(sampleParams, "AIzaValidTestKey12345", {
      rateLimiter: limiter,
      onFallback
    });
    expect(badJsonPlan.source).toBe("BreatheSafe India Atmospheric Engine");

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }))
      .mockRejectedValueOnce(new Error("Network dropped"));
    const netErrRes = await callGeminiModels("AIzaValidTestKey12345", "ctx", "", "hi", { rateLimiter: limiter });
    expect(netErrRes.errorStatus).toBe(502);

    const rlPlan = await synthesizeCustomActionPlan(sampleParams, "AIzaValidTestKey12345", {
      rateLimiter: strictLimiter,
      onFallback
    });
    expect(rlPlan.source).toBe("BreatheSafe India Atmospheric Engine");
    expect(onFallback).toHaveBeenLastCalledWith(expect.stringContaining("rate limit"));

    // Whitespace key, non-array/empty candidates, and AbortError timeout handling
    expect((await callGeminiModels("   ", "ctx", "", "hi")).text).toBeNull();
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ candidates: [] }), { status: 200, headers: { "content-type": "application/json" } })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ candidates: null }), { status: 200, headers: { "content-type": "application/json" } })
      );
    expect((await callGeminiModels("AIzaValidTestKey12345", "ctx", "", "hi", { rateLimiter: limiter })).text).toBeNull();

    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(Object.assign(new Error("Timed out"), { name: "AbortError" }));
    expect((await callGeminiModels("AIzaValidTestKey12345", "ctx", "", "hi", { rateLimiter: limiter })).aborted).toBe(true);

    // Offline advisor + localActionPlan edge branches
    const metroRoutine = buildOfflineAtmosphericReply({
      ...sampleParams,
      userMsg: "routine",
      adoptedSwaps: ["commute_metro"]
    });
    expect(metroRoutine).toContain("Metro/EV");

    const lowAqiWalk = buildOfflineAtmosphericReply({
      ...sampleParams,
      effectiveAirData: { ...INITIAL_AIR_DATA, aqi: 150 },
      userMsg: "morning walk",
      adoptedSwaps: []
    });
    expect(lowAqiWalk).toContain("acceptable");

    const fallbackSocRwa = buildOfflineAtmosphericReply({
      ...sampleParams,
      societyName: "",
      userMsg: "society rwa",
      adoptedSwaps: []
    });
    expect(fallbackSocRwa).toContain("Our Society");

    const metroWfhPlan = buildLocalActionPlan({
      ...sampleParams,
      routineBlocks: [],
      lifestyle: { ...DEFAULT_LIFESTYLE, commuteMode: "metro_car" }
    });
    expect(metroWfhPlan.routine).toContain("Morning Lockdown");
    expect(metroWfhPlan.ecoSwap).toContain("cabin recirculation");

    // Aborted synthesizeCustomActionPlan does not invoke onFallback
    const abortedAc = new AbortController();
    abortedAc.abort();
    const abortFallback = vi.fn();
    const abortedPlan = await synthesizeCustomActionPlan(sampleParams, "AIzaValidTestKey12345", {
      signal: abortedAc.signal,
      onFallback: abortFallback
    });
    expect(abortedPlan).toEqual(buildLocalActionPlan(sampleParams));
    expect(abortFallback).not.toHaveBeenCalled();
  });
});
