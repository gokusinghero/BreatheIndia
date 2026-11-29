import { useState } from "react";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_PREFIX } from "../src/constants/scientific";
import { DEFAULT_CITY } from "../src/data/cities";
import { INITIAL_AIR_DATA } from "../src/data/defaults";
import * as aiAdvisor from "../src/services/aiAdvisor";
import { clearAirQualityCache } from "../src/services/airQualityApi";
import * as geminiClient from "../src/services/geminiClient";
import { useAiCopilot } from "../src/hooks/useAiCopilot";
import { useAirTelemetry } from "../src/hooks/useAirTelemetry";
import { useBreatheSafeState } from "../src/hooks/useBreatheSafeState";
import { cancelAndSuppressStorageWrites, useDebouncedStorage } from "../src/hooks/useDebouncedStorage";
import { useHouseholdPreferences } from "../src/hooks/useHouseholdPreferences";

describe("Custom Hooks Behavior & Edge Cases", () => {
  beforeEach(() => {
    localStorage.clear();
    clearAirQualityCache();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("skips initial mount writes, suppresses same-batch clear resets, and persists immediate post-clear edits", () => {
    const keyChanged = `${STORAGE_PREFIX}test_changed`;
    const keyUnchanged = `${STORAGE_PREFIX}test_unchanged`;
    const { result, unmount } = renderHook(() => {
      const [changedVal, setChangedVal] = useState("initial");
      const [unchangedVal, setUnchangedVal] = useState(150);
      useDebouncedStorage(keyChanged, changedVal, 150);
      useDebouncedStorage(keyUnchanged, unchangedVal, 150);
      return { setChangedVal, setUnchangedVal };
    });

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(localStorage.getItem(keyChanged)).toBeNull();
    expect(localStorage.getItem(keyUnchanged)).toBeNull();

    act(() => {
      result.current.setChangedVal("updated");
    });
    act(() => {
      vi.advanceTimersByTime(160);
    });
    expect(localStorage.getItem(keyChanged)).toBe('"updated"');

    act(() => {
      cancelAndSuppressStorageWrites();
      localStorage.clear();
      result.current.setChangedVal("initial");
      result.current.setUnchangedVal(150);
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(localStorage.getItem(keyChanged)).toBeNull();
    expect(localStorage.getItem(keyUnchanged)).toBeNull();

    act(() => {
      result.current.setUnchangedVal(200);
    });
    act(() => {
      vi.advanceTimersByTime(160);
    });
    expect(localStorage.getItem(keyUnchanged)).toBe("200");
    unmount();
  });

  it("resolves happy-path GPS detection, refreshes telemetry, ignores stale GPS callbacks, handles aborted signals, and scales simulated PM2.5", async () => {
    let capturedSuccess: PositionCallback | null = null;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success: PositionCallback) => {
          capturedSuccess = success;
        })
      }
    });
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("Offline"))
      .mockImplementation(() =>
        Promise.resolve(
          new Response(JSON.stringify({ current: { us_aqi: 190, pm2_5: 90 } }), {
            status: 200,
            headers: { "content-type": "application/json" }
          })
        )
      );

    const showToast = vi.fn();
    const { result } = renderHook(() => useAirTelemetry(showToast));
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.errorMsg).toContain("Offline");

    const preAborted = new AbortController();
    preAborted.abort();
    await act(async () => {
      await result.current.syncLiveTelemetry(DEFAULT_CITY, preAborted.signal);
    });

    // AbortError thrown by fetch should clear prior error without setting a new error message
    fetchSpy.mockRejectedValueOnce(Object.assign(new Error("Request aborted"), { name: "AbortError" }));
    await act(async () => {
      await result.current.syncLiveTelemetry(DEFAULT_CITY);
    });
    expect(result.current.errorMsg).toBeNull();

    await act(async () => {
      result.current.resetTelemetry();
      await Promise.resolve();
    });
    expect(result.current.errorMsg).toBeNull();
    expect(result.current.loading).toBe(false);

    // Refresh telemetry updates live airData from API
    const callsBeforeRefresh = fetchSpy.mock.calls.length;
    await act(async () => {
      result.current.handleRefreshTelemetry();
      await Promise.resolve();
    });
    expect(fetchSpy.mock.calls.length).toBeGreaterThan(callsBeforeRefresh);
    expect(result.current.airData.aqi).toBe(190);

    // Happy-path GPS detection resolves city coordinates and shows toast
    act(() => {
      result.current.handleDetectGPS();
    });
    await act(async () => {
      capturedSuccess?.({
        coords: { latitude: 28.5, longitude: 77.1 } as GeolocationCoordinates,
        timestamp: Date.now(),
        toJSON: () => ({})
      });
      await Promise.resolve();
    });
    expect(result.current.city.name).toBe("My Location (28.50, 77.10)");
    expect(result.current.city.state).toBe("GPS Telemetry");
    expect(showToast).toHaveBeenCalledWith("Synced local GPS atmospheric station");

    // Stale GPS callback is ignored after manual city selection
    await act(async () => {
      result.current.handleDetectGPS();
      result.current.handleSelectCity({ name: "Pune", state: "Maharashtra", lat: 18.52, lon: 73.85 });
      await Promise.resolve();
    });
    act(() => {
      capturedSuccess?.({
        coords: { latitude: 19.07, longitude: 72.87 } as GeolocationCoordinates,
        timestamp: Date.now(),
        toJSON: () => ({})
      });
    });
    expect(result.current.city.name).toBe("Pune");

    act(() => {
      result.current.setSimulatedAQI(400);
      result.current.setIsSimulatingAQI(true);
    });
    expect(result.current.effectiveAirData.trend[0]?.pm25).not.toBe(result.current.airData.trend[0]?.pm25);
  });

  it("covers toggleSwap off/on, blank society fallback, valid key save/clear, offline short-circuit, and live Gemini success, 429, 500 fallback, abort, and plan synthesis", async () => {
    localStorage.setItem(`${STORAGE_PREFIX}society_name`, JSON.stringify("<>"));
    const showToast = vi.fn();
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ current: { us_aqi: 160 } }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      )
    );
    const ctxSpy = vi.spyOn(aiAdvisor, "buildAiContextSummary");

    const { result } = renderHook(() => {
      const telemetry = useAirTelemetry(showToast);
      const prefs = useHouseholdPreferences(DEFAULT_CITY, INITIAL_AIR_DATA, "3 PM – +2 hrs");
      const ai = useAiCopilot(telemetry, prefs, showToast);
      return { ai, prefs };
    });
    await act(async () => {
      await Promise.resolve();
    });

    const initialSendFn = result.current.ai.handleSendMessage;
    const initialPlanFn = result.current.ai.handleGenerateCustomPlan;

    // Toggle default adopted swaps OFF, verify None, then toggle back ON
    act(() => {
      result.current.prefs.setRoomSqFt(220);
      result.current.prefs.toggleSwap("wet_pocha");
      result.current.prefs.toggleSwap("cooking_induction");
      result.current.prefs.setIndoorActions({
        doorTape: false, wetMop: false, hepaFilter: false,
        kitchenExhaust: false, zeroSmokePrayer: false, plantCarbon: false
      });
    });
    expect(result.current.prefs.adoptedSwaps).toEqual([]);
    expect(result.current.prefs.societyName).toBe("Our Society");
    expect(result.current.prefs.activeHackNames).toBe("None");
    expect(result.current.prefs.activeSwapNames).toBe("None");
    expect(result.current.ai.handleSendMessage).toBe(initialSendFn);
    expect(result.current.ai.handleGenerateCustomPlan).toBe(initialPlanFn);

    act(() => {
      result.current.prefs.toggleSwap("wet_pocha");
    });
    expect(result.current.prefs.adoptedSwaps).toContain("wet_pocha");
    expect(result.current.prefs.activeSwapNames).toBe("Zero-Resuspension Cleaning");

    const msgCountBeforeBlank = result.current.ai.messages.length;
    await act(async () => {
      await result.current.ai.handleSendMessage("   ");
    });
    expect(result.current.ai.messages.length).toBe(msgCountBeforeBlank);

    // Offline path skips Gemini context summary
    await act(async () => {
      await result.current.ai.handleSendMessage("What mask should I wear?");
      vi.advanceTimersByTime(100);
    });
    expect(ctxSpy).not.toHaveBeenCalled();

    // Invalid key check
    act(() => {
      result.current.ai.setInputKey("bad");
    });
    act(() => {
      result.current.ai.handleSaveKey();
    });
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining("Invalid API key"));
    expect(result.current.ai.apiKey).toBe("");

    // Valid key save flow
    act(() => {
      result.current.ai.setInputKey("AIzaValidSessionTestKey12345");
    });
    act(() => {
      result.current.ai.handleSaveKey();
    });
    expect(result.current.ai.apiKey).toBe("AIzaValidSessionTestKey12345");
    expect(showToast).toHaveBeenCalledWith("Gemini key active in session memory only (never stored).");

    const geminiSpy = vi
      .spyOn(geminiClient, "callGeminiModels")
      .mockResolvedValueOnce({ text: "Wear N95 outdoors.", model: "gemini-2.5-flash", errorStatus: null, rateLimited: false })
      .mockResolvedValueOnce({ text: null, model: null, errorStatus: 429, rateLimited: true })
      .mockResolvedValueOnce({ text: null, model: null, errorStatus: 500, rateLimited: false })
      .mockResolvedValueOnce({ text: null, model: null, errorStatus: null, rateLimited: false, aborted: true });

    await act(async () => {
      await result.current.ai.handleSendMessage("Live mask tip?");
    });
    expect(ctxSpy).toHaveBeenCalledTimes(1);
    expect(result.current.ai.messages.at(-1)?.text).toBe("Wear N95 outdoors.");

    const msgCountBefore429 = result.current.ai.messages.length;
    await act(async () => {
      await result.current.ai.handleSendMessage("Rate limit turn");
      vi.advanceTimersByTime(100);
    });
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining("rate limit"));
    expect(result.current.ai.messages.length).toBe(msgCountBefore429 + 2);
    expect(result.current.ai.messages.at(-1)?.role).toBe("assistant");

    const msgCountBefore500 = result.current.ai.messages.length;
    await act(async () => {
      await result.current.ai.handleSendMessage("Server error turn");
      vi.advanceTimersByTime(100);
    });
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining("Gemini API returned 500"));
    expect(result.current.ai.messages.length).toBe(msgCountBefore500 + 2);
    expect(result.current.ai.messages.at(-1)?.text).toMatch(/Delhi NCR|AQI/i);

    await act(async () => {
      await result.current.ai.handleSendMessage("Aborted turn");
    });
    expect(geminiSpy).toHaveBeenCalledTimes(4);
    expect(result.current.ai.messages.every((m) => typeof m.id === "string" && m.id.length > 0)).toBe(true);

    // Valid key clear flow
    act(() => {
      result.current.ai.setInputKey("");
    });
    act(() => {
      result.current.ai.handleSaveKey();
    });
    expect(result.current.ai.apiKey).toBe("");
    expect(showToast).toHaveBeenCalledWith("API key cleared.");

    await act(async () => {
      await result.current.ai.handleGenerateCustomPlan();
    });
    expect(result.current.ai.customActionPlan?.headline).toBeTruthy();

    act(() => {
      result.current.ai.resetAiState();
    });
    expect(result.current.ai.customActionPlan).toBeNull();
    expect(result.current.ai.messages[0]?.text).toContain("Delhi NCR");
  });

  it("handles GPS denial, invalid coordinates, and missing geolocation", async () => {
    const showToast = vi.fn();
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ current: { us_aqi: 160 } }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      )
    );

    Object.defineProperty(navigator, "geolocation", { configurable: true, value: undefined });
    const { result } = renderHook(() => useAirTelemetry(showToast));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.handleDetectGPS();
    });
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining("GPS unavailable"));

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success: PositionCallback) =>
          success({
            coords: { latitude: 999, longitude: 77 } as GeolocationCoordinates,
            timestamp: Date.now(),
            toJSON: () => ({})
          })
        )
      }
    });
    act(() => {
      result.current.handleDetectGPS();
    });
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining("invalid GPS coordinates"));

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((_s: PositionCallback, err?: PositionErrorCallback) =>
          err?.({ code: 1, message: "Denied", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 })
        )
      }
    });
    act(() => {
      result.current.handleDetectGPS();
    });
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining("Location permission denied"));
  });

  it("expires toast/copy timers, clears pending timers on unmount, resets in-flight AI loading, and flushes dirty storage on unmount", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ current: { us_aqi: 160 } }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      )
    );
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });

    const { result, unmount } = renderHook(() => useBreatheSafeState());
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.ui.showToast("Alert 1");
    });
    expect(result.current.ui.toastMsg).toBe("Alert 1");
    act(() => {
      vi.advanceTimersByTime(3250);
    });
    expect(result.current.ui.toastMsg).toBeNull();

    await act(async () => {
      await result.current.ui.copyToClipboard("hello", "clip-1", "Copied!");
    });
    expect(result.current.ui.copiedId).toBe("clip-1");
    act(() => {
      vi.advanceTimersByTime(2550);
    });
    expect(result.current.ui.copiedId).toBeNull();

    // Unmount with active toast and copy timers queued
    await act(async () => {
      await result.current.ui.copyToClipboard("hello 2", "clip-2", "Still active");
    });
    unmount();

    // resetAiState clears aiLoading and isGeneratingPlan while requests are in-flight
    vi.spyOn(geminiClient, "callGeminiModels").mockImplementation(
      () => new Promise(() => {})
    );
    const showToast = vi.fn();
    const { result: aiHook } = renderHook(() => {
      const telemetry = useAirTelemetry(showToast);
      const prefs = useHouseholdPreferences(DEFAULT_CITY, INITIAL_AIR_DATA, "3 PM");
      return useAiCopilot(telemetry, prefs, showToast);
    });
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      aiHook.current.setInputKey("AIzaInFlightTestKey12345");
    });
    act(() => {
      aiHook.current.handleSaveKey();
    });
    act(() => {
      void aiHook.current.handleSendMessage("In-flight chat");
      void aiHook.current.handleGenerateCustomPlan();
    });
    expect(aiHook.current.aiLoading).toBe(true);
    expect(aiHook.current.isGeneratingPlan).toBe(true);
    act(() => {
      aiHook.current.resetAiState();
    });
    expect(aiHook.current.aiLoading).toBe(false);
    expect(aiHook.current.isGeneratingPlan).toBe(false);

    // useDebouncedStorage flushes dirty writes on key change + unmount, and survives throwing saveStored
    const dirtyKeyA = `${STORAGE_PREFIX}dirty_a`;
    const dirtyKeyB = `${STORAGE_PREFIX}dirty_b`;
    const { rerender, unmount: unmountDirty } = renderHook(
      ({ storageKey, val }: { readonly storageKey: string; readonly val: string }) => {
        useDebouncedStorage(storageKey, val, 500);
      },
      { initialProps: { storageKey: dirtyKeyA, val: "one" } }
    );
    rerender({ storageKey: dirtyKeyB, val: "two" });
    unmountDirty();
    expect(localStorage.getItem(dirtyKeyB)).toBe('"two"');

    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Quota");
    });
    const { rerender: rerenderThrow, unmount: unmountThrow } = renderHook(
      ({ val }: { readonly val: string }) => {
        useDebouncedStorage(`${STORAGE_PREFIX}throw_key`, val, 50);
      },
      { initialProps: { val: "a" } }
    );
    rerenderThrow({ val: "b" });
    act(() => {
      vi.advanceTimersByTime(60);
    });
    rerenderThrow({ val: "c" });
    expect(() => unmountThrow()).not.toThrow();
  });
});
