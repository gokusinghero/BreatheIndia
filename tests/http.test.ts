import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSafeUrl, fetchJson, fetchWithTimeout, isJsonResponse } from "../src/utils/http";

describe("HTTP Utilities", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("constructs encoded HTTPS URLs with URLSearchParams and rejects non-HTTPS protocols", () => {
    const url = buildSafeUrl("https://wa.me/", { text: "Hello & AQI=285" });
    expect(url).toBe("https://wa.me/?text=Hello+%26+AQI%3D285");
    expect(() => buildSafeUrl("http://example.com/api", { q: "delhi" })).toThrow("HTTPS");
    expect(() => buildSafeUrl("javascript:alert(1)", {})).toThrow("HTTPS");
  });

  it("detects JSON content-type case-insensitively", () => {
    expect(isJsonResponse({ headers: new Headers({ "Content-Type": "application/json; charset=utf-8" }) })).toBe(true);
    expect(isJsonResponse({ headers: new Headers({ "Content-Type": "text/html" }) })).toBe(false);
    expect(isJsonResponse(null)).toBe(false);
  });

  it("aborts immediately when passed an already-aborted external signal", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((_url, init) => {
      return new Promise((_, reject) => {
        if (init?.signal?.aborted) {
          reject(Object.assign(new Error("Aborted"), { name: "AbortError" }));
        }
      });
    });
    const controller = new AbortController();
    controller.abort();
    await expect(fetchWithTimeout("https://example.com", { signal: controller.signal })).rejects.toThrow("Aborted");
  });

  it("aborts via timer when request exceeds timeoutMs", async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, "fetch").mockImplementation((_url, init) => {
      return new Promise((_, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(Object.assign(new Error("Timed out"), { name: "AbortError" }));
        });
      });
    });

    const pending = fetchWithTimeout("https://example.com", {}, 50);
    const assertion = expect(pending).rejects.toThrow("Timed out");
    await vi.advanceTimersByTimeAsync(60);
    await assertion;
  });

  it("validates HTTP status and JSON content-type in fetchJson", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } })
    );
    await expect(fetchJson<{ ok: boolean }>("https://example.com/ok", {}, 5000, "Test API")).resolves.toEqual({ ok: true });

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("err", { status: 500, headers: { "content-type": "text/plain" } })
    );
    await expect(fetchJson("https://example.com/fail", {}, 5000, "Test API")).rejects.toThrow("Test API returned HTTP 500");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("<html/>", { status: 200, headers: { "content-type": "text/html" } })
    );
    await expect(fetchJson("https://example.com/html", {}, 5000, "Test API")).rejects.toThrow("Test API returned non-JSON response");
  });
});
