import { configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BreatheSafeApp from "../src/BreatheSafeApp";
import { clearAirQualityCache } from "../src/services/airQualityApi";

configure({ asyncUtilTimeout: 10000 });

function parseHexRgb(hex: string): readonly [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) throw new Error(`Expected 6-digit hex color, got ${hex}`);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16)
  ];
}

function compositeOver(fgHex: string, alpha: number, bgHex: string): string {
  const [fr, fg, fb] = parseHexRgb(fgHex);
  const [br, bg, bb] = parseHexRgb(bgHex);
  const mix = (f: number, b: number) => Math.round(f * alpha + b * (1 - alpha));
  return `#${[mix(fr, br), mix(fg, bg), mix(fb, bb)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function relativeLuminance(hex: string): number {
  const channels = parseHexRgb(hex).map((c) => {
    const srgb = c / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

async function runAxe(container: HTMLElement): Promise<void> {
  const results = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } }
  });
  expect(results.violations).toEqual([]);
}

function firstEl<T>(items: readonly T[]): T {
  const item = items[0];
  if (!item) throw new Error("Expected at least one matching element");
  return item;
}

describe("BreatheSafe India WCAG Accessibility & Privacy Controls", () => {
  beforeEach(() => {
    localStorage.clear();
    clearAirQualityCache();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ current: { us_aqi: 260, pm2_5: 140 } }), {
        status: 200,
        headers: { "content-type": "application/json" }
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("verifies WCAG 2.1 AA contrastRatio >= 4.5 across all primary UI and AQI band token pairs", () => {
    const tokenPairs: readonly { readonly name: string; readonly fg: string; readonly bg: string }[] = [
      { name: "white on teal-700 primary CTA", fg: "#ffffff", bg: "#0F766E" },
      { name: "zinc-200 on primary canvas #090D0C", fg: "#e4e4e7", bg: "#090D0C" },
      { name: "zinc-300 on card surface #111816", fg: "#d4d4d8", bg: "#111816" },
      { name: "zinc-100 on elevated surface #18221F", fg: "#f4f4f5", bg: "#18221F" },
      { name: "teal-300 on card surface #111816", fg: "#5eead4", bg: "#111816" },
      { name: "teal-200 on primary canvas #090D0C", fg: "#99f6e4", bg: "#090D0C" },
      { name: "amber-200 on primary canvas #090D0C", fg: "#fde68a", bg: "#090D0C" },
      { name: "amber-300 on card surface #111816", fg: "#fcd34d", bg: "#111816" },
      { name: "zinc-400 on primary canvas #090D0C", fg: "#a1a1aa", bg: "#090D0C" },
      { name: "Good band teal-200 on teal-950", fg: "#99f6e4", bg: "#042f2e" },
      { name: "Good band teal-200 on teal-950/70 over #111816", fg: "#99f6e4", bg: compositeOver("#042f2e", 0.7, "#111816") },
      { name: "Moderate band amber-200 on amber-950", fg: "#fde68a", bg: "#451a03" },
      { name: "Moderate band amber-200 on amber-950/70 over #111816", fg: "#fde68a", bg: compositeOver("#451a03", 0.7, "#111816") },
      { name: "Severe band rose-200 on rose-950", fg: "#fecdd3", bg: "#4c0519" },
      { name: "Severe band rose-200 on rose-950/70 over #111816", fg: "#fecdd3", bg: compositeOver("#4c0519", 0.7, "#111816") },
      { name: "Very Unhealthy red-300 on red-950", fg: "#fca5a5", bg: "#450a0a" },
      { name: "Very Unhealthy red-200 on red-950/70 over #111816", fg: "#fecaca", bg: compositeOver("#450a0a", 0.7, "#111816") },
      { name: "Poor band orange-200 on orange-950", fg: "#fed7aa", bg: "#431407" },
      { name: "Poor band orange-200 on orange-950/70 over #111816", fg: "#fed7aa", bg: compositeOver("#431407", 0.7, "#111816") }
    ];

    for (const pair of tokenPairs) {
      expect(contrastRatio(pair.fg, pair.bg), pair.name).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("renders unique semantic landmarks, skip link, h1, and passes axe-core across all 6 tabs", async () => {
    const { container } = render(<BreatheSafeApp />);
    expect(screen.getByText("Skip to main content")).toBeInTheDocument();
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Station controls" })).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Application sections" })).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Mobile application sections" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("BreatheSafe India");

    const tabNames = [/Dashboard/i, /Daily Routine/i, /Indoor Hacks/i, /Eco Swaps/i, /Community/i, /AI Co-Pilot/i];
    for (const name of tabNames) {
      fireEvent.click(firstEl(screen.getAllByRole("tab", { name })));
      expect(await screen.findByRole("tabpanel")).toBeInTheDocument();
      await runAxe(container);
    }
  }, 45000);

  it("passes axe-core with CitySearchModal & PrivacyModal open and never stores Gemini API keys", async () => {
    const rootDiv = document.createElement("div");
    rootDiv.id = "root";
    document.body.appendChild(rootDiv);

    render(<BreatheSafeApp />, { container: rootDiv });
    fireEvent.click(firstEl(screen.getAllByRole("button", { name: /Select city, currently/i })));
    const searchDialog = await screen.findByRole("dialog");
    expect(searchDialog).toHaveAttribute("aria-modal", "true");
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByLabelText(/Search Indian city/i))
    );
    await runAxe(document.body);
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    fireEvent.click(firstEl(screen.getAllByRole("tab", { name: /AI Co-Pilot/i })));
    const keyInput = await screen.findByLabelText(/Optional Gemini API Key/i);
    fireEvent.change(keyInput, { target: { value: "AIzaSessionOnlyTest12345" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));
    expect(localStorage.getItem("bs_gemini_key")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Privacy, Terms & Clear Data/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await runAxe(document.body);
    rootDiv.remove();
  }, 30000);
});
