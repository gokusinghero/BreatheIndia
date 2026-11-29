import { describe, expect, it } from "vitest";
import { DEFAULT_CITY } from "../src/data/cities";
import { DEFAULT_INDOOR_ACTIONS, DEFAULT_LIFESTYLE, DEFAULT_RWA_PLEDGES, INITIAL_AIR_DATA } from "../src/data/defaults";
import { computePersonalMetrics } from "../src/utils/metrics";
import { buildWhatsAppBroadcasts, computeRwaMetrics } from "../src/utils/rwaMetrics";

describe("RWA Multiplier & Broadcasts", () => {
  it("clamps flat counts and calculates guard gates and savings proportionally", () => {
    const zeroPledge = computeRwaMetrics(10, { guardHeaters: false, dampMopping: false, noLeafBurning: false, noIdling: false });
    expect(zeroPledge.flatCount).toBe(20);
    expect(zeroPledge.dailyPmSavedKg).toBe(0);

    const active = computeRwaMetrics(240, { ...DEFAULT_RWA_PLEDGES, noIdling: true });
    expect(active.gates).toBe(6);
    expect(active.totalPmSavedKgMonth).toBeGreaterThan(400);
    expect(active.winterPmSavedKg).toBeGreaterThan(active.totalPmSavedKgMonth);
  });

  it("generates sanitized WhatsApp circulars with society fallback when empty", () => {
    const metrics = computePersonalMetrics(INITIAL_AIR_DATA, DEFAULT_LIFESTYLE, DEFAULT_INDOOR_ACTIONS);
    const rwaMetrics = computeRwaMetrics(120, DEFAULT_RWA_PLEDGES);
    const items = buildWhatsAppBroadcasts({
      city: DEFAULT_CITY,
      airData: INITIAL_AIR_DATA,
      metrics,
      rwaMetrics,
      safestWindow: "3 PM – +2 hrs",
      societyName: "  <>   "
    });
    expect(items).toHaveLength(3);
    expect(items[0]?.message).toContain("Our Society");
    expect(items[1]?.message).toContain("3 PM");
    expect(items[2]?.message).toContain(String(metrics.protectedIndoorAQI));
  });
});
