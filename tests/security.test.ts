import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import headersText from "../public/_headers?raw";

vi.mock("vite", () => ({
  defineConfig: (cfg: unknown) => cfg
}));
vi.mock("@vitejs/plugin-react", () => ({
  default: () => ({ name: "react" })
}));

import { STORAGE_PREFIX } from "../src/constants/scientific";
import { buildSafeUrl } from "../src/utils/http";
import {
  createBooleanMapValidator,
  isValidAdoptedSwaps,
  isValidAirData,
  isValidCity,
  isValidFlatCount,
  isValidIndoorActions,
  isValidIntegerCount,
  isValidLifestyle,
  isValidRoomSqFt,
  isValidRoutineMap,
  isValidRwaMap,
  isValidString,
  isValidStringArray,
  sanitizeCity
} from "../src/utils/schemas";
import {
  RateLimiter,
  isValidApiKeyFormat,
  sanitizeAiOutput,
  sanitizeErrorMessage,
  sanitizeLiveInput,
  sanitizeObjectDeep,
  sanitizeText,
  validateCoordinates
} from "../src/utils/security";
import { clearAllStored, containsSensitiveKey, loadStored, saveStored } from "../src/utils/storage";
import { PRODUCTION_CSP } from "../vite.config";

describe("Security, Sanitization & Storage Guards", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sanitizes live typing without stripping trailing spaces, while sanitizeText trims", () => {
    expect(sanitizeLiveInput("Greenview <Phase> ", 80)).toBe("Greenview Phase ");
    expect(sanitizeText("  Delhi\n<script>alert(1)</script>  ", 30)).toBe("Delhi scriptalert(1)/script");
    expect(sanitizeText(12345)).toBe("");
    expect(sanitizeLiveInput(null)).toBe("");
  });

  it("validates coordinate ranges and API key formats safely", () => {
    expect(validateCoordinates(28.61, 77.2)).toEqual({ valid: true, lat: 28.61, lon: 77.2 });
    expect(validateCoordinates(95, 77.2).valid).toBe(false);
    expect(validateCoordinates("", 77.2).valid).toBe(false);
    expect(isValidApiKeyFormat("AIzaSyDummyKey123456")).toBe(true);
    expect(isValidApiKeyFormat("short")).toBe(false);
    expect(isValidApiKeyFormat("bad key\r\nHeader: x")).toBe(false);
  });

  it("blocks credentials and nested sensitive keys while permitting benign society names containing sk-", () => {
    expect(() => saveStored("gemini_api_key", "AIzaSyDummyKey123456")).toThrow();
    expect(() => saveStored(`${STORAGE_PREFIX}society_name`, "AIzaSySecretTokenValue99")).toThrow();
    expect(() => saveStored(`${STORAGE_PREFIX}society_name`, "sk-LiveToken123456")).toThrow();
    expect(() => saveStored(`${STORAGE_PREFIX}nested`, { profile: { apiKey: "plain-text-secret" } })).toThrow();
    expect(containsSensitiveKey([{ token: "abc" }])).toBe(true);
    expect(containsSensitiveKey({ society: "Greenview" })).toBe(false);
    expect(() => saveStored(`${STORAGE_PREFIX}society_name`, "Task-Management Enclave")).not.toThrow();
    expect(() => saveStored(`${STORAGE_PREFIX}society_name`, "Dusk-Apartments")).not.toThrow();
  });

  it("strips prototype-pollution keys and clears bs_ keys cleanly", () => {
    const polluted = JSON.parse('{"__proto__":{"admin":true},"constructor":{"bad":1},"name":"Kanpur"}');
    const clean = sanitizeObjectDeep(polluted) as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(clean, "__proto__")).toBe(false);
    expect(({} as Record<string, unknown>).admin).toBeUndefined();

    saveStored(`${STORAGE_PREFIX}city`, { name: "Delhi", state: "Delhi", lat: 28.6, lon: 77.2 });
    saveStored("external_pref", "keep");
    expect(clearAllStored(STORAGE_PREFIX)).toBe(1);
    expect(localStorage.getItem("external_pref")).toBe('"keep"');
  });

  it("validates hardened schemas strictly including city state, integer counts, allowlists, and full AirData", () => {
    expect(isValidCity({ name: "Pune", state: "Maharashtra", country: "India", lat: 18.5, lon: 73.8 })).toBe(true);
    expect(isValidCity({ name: "Pune", lat: 18.5, lon: 73.8 })).toBe(false);
    expect(isValidCity({ name: " <> ", state: "MH", lat: 18.5, lon: 73.8 })).toBe(false);
    expect(isValidCity({ name: "Pune", state: "MH", country: 123, lat: 18.5, lon: 73.8 })).toBe(false);

    expect(isValidIntegerCount(4, 1, 20)).toBe(true);
    expect(isValidIntegerCount(4.5, 1, 20)).toBe(false);
    expect(
      isValidLifestyle({
        hasKids: true,
        hasSeniors: false,
        hasAsthma: false,
        burnsIncense: true,
        familySize: 4,
        commuteKm: 12,
        commuteMode: "auto_bus",
        homeType: "ground_roadside",
        cookingStyle: "gas_tadka"
      })
    ).toBe(true);
    expect(isValidLifestyle({ hasKids: "yes" })).toBe(false);
    expect(isValidRoomSqFt(150)).toBe(true);
    expect(isValidRoomSqFt(20)).toBe(false);
    expect(isValidFlatCount(120)).toBe(true);
    expect(isValidFlatCount(120.5)).toBe(false);

    expect(
      isValidAirData({
        aqi: 120, pm25: 50, pm10: 85, no2: 20, so2: 10, o3: 30, co: 350,
        updatedAt: "10:00", trend: [{ time: "6 AM", aqi: 120, pm25: 50 }]
      })
    ).toBe(true);
    expect(isValidAirData({ aqi: 120, pm25: 50, trend: [] })).toBe(false);
    expect(
      isValidAirData({
        aqi: 120, pm25: 50, pm10: 85, no2: 20, so2: 10, o3: 30, co: 350,
        updatedAt: "10:00", trend: [{ time: "6 AM", aqi: "bad", pm25: 50 }]
      })
    ).toBe(false);
    expect(isValidAirData("bad")).toBe(false);
    expect(isValidString("hello")).toBe(true);
    expect(isValidString(42)).toBe(false);
    expect(isValidStringArray(["a", "b"])).toBe(true);
    expect(isValidStringArray(["a", "b"], ["a", "b", "c"])).toBe(true);
    expect(isValidStringArray(["a", "rogue"], ["a", "b"])).toBe(false);
    expect(isValidStringArray([42])).toBe(false);

    const mapValidator = createBooleanMapValidator(["a", "b"]);
    expect(mapValidator({ a: true, b: false })).toBe(true);
    expect(mapValidator({ a: true, injected: true })).toBe(false);
    expect(mapValidator("not-an-object")).toBe(false);
    expect(isValidAdoptedSwaps(["wet_pocha"])).toBe(true);
    expect(isValidAdoptedSwaps(["unknown_swap"])).toBe(false);
    expect(isValidIndoorActions({ doorTape: true })).toBe(true);
    expect(isValidRoutineMap({ morning_lockdown: true })).toBe(true);
    expect(isValidRoutineMap({ bogus_block: true })).toBe(false);
    expect(isValidRwaMap({ guardHeaters: true })).toBe(true);
    expect(isValidStringArray("not-array")).toBe(false);
  });

  it("enforces sliding-window RateLimiter and scrubs leaked keys without corrupting Dusk-Apartments", () => {
    const limiter = new RateLimiter({ maxRequests: 2, windowMs: 1000, cooldownMs: 100 });
    expect(limiter.tryAcquire(1000).allowed).toBe(true);
    expect(limiter.tryAcquire(1050).allowed).toBe(false);
    expect(limiter.tryAcquire(1100).allowed).toBe(true);
    expect(limiter.tryAcquire(1300).allowed).toBe(false);

    expect(sanitizeAiOutput('<b>Tip</b> javascript:alert(1)')).toBe("Tip [blocked-uri]:alert(1)");
    expect(sanitizeAiOutput(999)).toBe("");
    expect(sanitizeErrorMessage(new Error("Dusk-Apartments offline"))).toBe("Dusk-Apartments offline");
    expect(
      sanitizeErrorMessage(new Error("Fail ?x-goog-api-key=secret&access_token=tok AIzaFakeKeyValue1234567 sk-LiveToken123456"))
    ).toBe("Fail ?x-goog-api-key=[REDACTED]&access_token=[REDACTED] [REDACTED_KEY] [REDACTED_KEY]");
    expect(sanitizeErrorMessage("")).toBe("Unexpected error");
    expect(loadStored("missing_key", { ok: true })).toEqual({ ok: true });

    localStorage.setItem(`${STORAGE_PREFIX}bad_json`, "{broken");
    expect(loadStored(`${STORAGE_PREFIX}bad_json`, { ok: true })).toEqual({ ok: true });

    localStorage.setItem(`${STORAGE_PREFIX}wrong_shape`, "[]");
    expect(loadStored(`${STORAGE_PREFIX}wrong_shape`, { ok: true })).toEqual({ ok: true });

    saveStored(`${STORAGE_PREFIX}valid_obj`, { name: "Kanpur", state: "UP", lat: 26.44, lon: 80.33 });
    expect(loadStored(`${STORAGE_PREFIX}valid_obj`, { name: "Default", state: "X", lat: 0, lon: 0 }, isValidCity).name).toBe("Kanpur");

    localStorage.setItem(`${STORAGE_PREFIX}invalid_city`, JSON.stringify({ name: "", state: "S", lat: 999, lon: 0 }));
    expect(loadStored(`${STORAGE_PREFIX}invalid_city`, { name: "Fallback", state: "S", lat: 10, lon: 20 }, isValidCity).name).toBe("Fallback");

    limiter.reset();
    expect(limiter.tryAcquire(2000).allowed).toBe(true);
  });

  it("covers schema edge rejections, sanitizeCity, circular keys, storage failures, credential URLs, and CSP parity", () => {
    expect(isValidCity(null)).toBe(false);
    expect(isValidCity({ name: "<script>alert(1)</script>", state: "Delhi", lat: 28.6, lon: 77.2 })).toBe(false);
    expect(isValidCity({ name: "Pune", state: "MH", lat: 18.5, lon: 73.8, regionType: "desert" })).toBe(false);

    const cleanedCity = sanitizeCity({
      name: "  Mumbai <West> ",
      state: " Maharashtra ",
      country: " India ",
      lat: 19.07,
      lon: 72.87,
      regionType: "coastal",
      smogDrivers: "Sea haze <dust>",
      localTip: "Vent <b>afternoon</b>"
    });
    expect(cleanedCity).toEqual({
      name: "Mumbai West",
      state: "Maharashtra",
      country: "India",
      lat: 19.07,
      lon: 72.87,
      regionType: "coastal",
      smogDrivers: "Sea haze dust",
      localTip: "Vent bafternoon/b"
    });

    const baseLife = {
      hasKids: true,
      hasSeniors: false,
      hasAsthma: false,
      burnsIncense: false,
      familySize: 4,
      commuteKm: 10,
      commuteMode: "auto_bus",
      homeType: "ground_roadside",
      cookingStyle: "gas_tadka"
    };
    expect(isValidLifestyle(null)).toBe(false);
    expect(isValidLifestyle({ ...baseLife, commuteMode: "helicopter" })).toBe(false);
    expect(isValidLifestyle({ ...baseLife, homeType: "treehouse" })).toBe(false);
    expect(isValidLifestyle({ ...baseLife, cookingStyle: "wood_chulha" })).toBe(false);
    expect(isValidLifestyle({ ...baseLife, familySize: 0 })).toBe(false);

    const validAir = {
      aqi: 120,
      pm25: 50,
      pm10: 85,
      no2: 20,
      so2: 10,
      o3: 30,
      co: 350,
      updatedAt: "10:00",
      trend: [{ time: "6 AM", aqi: 120, pm25: 50 }]
    };
    expect(isValidAirData({ ...validAir, pm25: -5 })).toBe(false);
    expect(isValidAirData({ ...validAir, updatedAt: 1000 })).toBe(false);
    expect(isValidAirData({ ...validAir, trend: Array.from({ length: 25 }, () => ({ time: "6 AM", aqi: 10, pm25: 5 })) })).toBe(false);
    expect(isValidAirData({ ...validAir, trend: [null] })).toBe(false);

    const openMap = createBooleanMapValidator<Record<string, boolean>>();
    expect(openMap({ customFlag: true })).toBe(true);
    expect(openMap({ customFlag: "yes" })).toBe(false);
    expect(isValidStringArray(["x".repeat(65)])).toBe(false);

    const circular: Record<string, unknown> = {};
    circular.self = circular;
    expect(containsSensitiveKey(circular)).toBe(false);

    localStorage.setItem(`${STORAGE_PREFIX}prim`, JSON.stringify("hello"));
    expect(loadStored(`${STORAGE_PREFIX}prim`, "default")).toBe("hello");
    localStorage.setItem(`${STORAGE_PREFIX}null_obj`, "null");
    expect(loadStored(`${STORAGE_PREFIX}null_obj`, { a: 1 })).toEqual({ a: 1 });

    expect(() => saveStored(`${STORAGE_PREFIX}undef`, undefined)).not.toThrow();
    expect(localStorage.getItem(`${STORAGE_PREFIX}undef`)).toBeNull();

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => saveStored(`${STORAGE_PREFIX}quota`, { ok: true })).not.toThrow();

    vi.spyOn(Storage.prototype, "key").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(clearAllStored(STORAGE_PREFIX)).toBe(0);

    expect(sanitizeErrorMessage(new Error("x-goog-api-key: secret_xyz"))).toBe("x-goog-api-key: [REDACTED]");
    expect(() => buildSafeUrl("https://user:pass@example.com/v1", {})).toThrow("Unsafe URL credentials");

    const headerLine = headersText.split("\n").find((l: string) => l.includes("Content-Security-Policy:"));
    expect(headerLine).toBeTruthy();
    const parseDirectives = (raw: string): string[] =>
      raw
        .split(";")
        .map((d) => d.trim())
        .filter((d) => d.length > 0 && d !== "frame-ancestors 'none'");
    const headerCsp = (headerLine ?? "").replace(/^\s*Content-Security-Policy:\s*/, "");
    expect(parseDirectives(headerCsp)).toEqual(parseDirectives(PRODUCTION_CSP));
  });
});
