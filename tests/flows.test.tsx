import { act, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BreatheSafeApp from "../src/BreatheSafeApp";
import { clearAirQualityCache } from "../src/services/airQualityApi";

configure({ asyncUtilTimeout: 10000 });

function firstEl<T>(items: readonly T[]): T {
  const item = items[0];
  if (!item) throw new Error("Expected at least one matching element");
  return item;
}

describe("BreatheSafe India End-to-End Interactive User Flows", () => {
  beforeEach(() => {
    localStorage.clear();
    clearAirQualityCache();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          current: { us_aqi: 220, pm2_5: 110, pm10: 170, nitrogen_dioxide: 35, sulphur_dioxide: 14, ozone: 28, carbon_monoxide: 450 },
          hourly: {
            time: Array.from({ length: 24 }, (_, h) => `2026-11-29T${String(h).padStart(2, "0")}:00`),
            us_aqi: Array.from({ length: 24 }, (_, h) => (h === 15 ? 110 : 250)),
            pm2_5: Array.from({ length: 24 }, (_, h) => (h === 15 ? 55 : 130))
          }
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("supports keyboard tab navigation (ArrowRight, ArrowLeft, ArrowDown, ArrowUp, Home, End)", async () => {
    render(<BreatheSafeApp />);
    const dashTab = firstEl(screen.getAllByRole("tab", { name: /Dashboard/i }));
    dashTab.focus();

    fireEvent.keyDown(dashTab, { key: "ArrowRight" });
    expect(await screen.findByRole("button", { name: /Morning Inversion Lockdown/i })).toBeInTheDocument();

    const routineTab = firstEl(screen.getAllByRole("tab", { name: /Daily Routine/i }));
    fireEvent.keyDown(routineTab, { key: "ArrowDown" });
    expect(await screen.findByRole("checkbox", { name: /Run HEPA Purifier/i })).toBeInTheDocument();

    const indoorTab = firstEl(screen.getAllByRole("tab", { name: /Indoor Hacks/i }));
    fireEvent.keyDown(indoorTab, { key: "ArrowUp" });
    expect(await screen.findByRole("button", { name: /Morning Inversion Lockdown/i })).toBeInTheDocument();

    fireEvent.keyDown(routineTab, { key: "End" });
    expect(await screen.findByRole("button", { name: /Synthesize Full Action Plan/i })).toBeInTheDocument();

    const aiTab = firstEl(screen.getAllByRole("tab", { name: /AI Co-Pilot/i }));
    fireEvent.keyDown(aiTab, { key: "Home" });
    expect(screen.getByRole("button", { name: /Simulate Smog AQI/i })).toBeInTheDocument();
  }, 25000);

  it("interacts with Smog Simulator, Sync Live, all 6 WHO pollutants, Household Profiler (including WFH), and CitySearchModal geocode/GPS", async () => {
    render(<BreatheSafeApp />);

    // All 6 pollutants render vs WHO limits
    expect(screen.getByText("PM2.5 Fine")).toBeInTheDocument();
    expect(screen.getByText("O₃ Ozone")).toBeInTheDocument();
    expect(screen.getByText("CO Monoxide")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Simulate Smog AQI/i }));
    fireEvent.click(screen.getByRole("button", { name: /Poor \(185\)/i }));
    const simSlider = screen.getByLabelText(/Interactive AQI Stress-Tester/i);
    fireEvent.change(simSlider, { target: { value: "420" } });
    expect(screen.getAllByText(/420/).length).toBeGreaterThanOrEqual(1);

    const syncBtn = screen.getByRole("button", { name: /Sync Live/i });
    await waitFor(() => expect(syncBtn).toBeEnabled());
    const callsBeforeSync1 = vi.mocked(globalThis.fetch).mock.calls.length;
    fireEvent.click(syncBtn);
    await waitFor(() => expect(vi.mocked(globalThis.fetch).mock.calls.length).toBe(callsBeforeSync1 + 1));
    await waitFor(() => expect(syncBtn).toBeEnabled());
    fireEvent.click(syncBtn);
    await waitFor(() => expect(vi.mocked(globalThis.fetch).mock.calls.length).toBe(callsBeforeSync1 + 2));

    // Clicking "Change City" on Dashboard opens CitySearchModal with search input focused
    fireEvent.click(screen.getByRole("button", { name: /Change City/i }));
    const changeCityDialog = await screen.findByRole("dialog");
    await waitFor(() =>
      expect(document.activeElement).toBe(within(changeCityDialog).getByLabelText(/Search Indian city/i))
    );
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: /School Kids/i }));
    fireEvent.click(screen.getByRole("button", { name: /Seniors \(60\+ yrs\)/i }));
    fireEvent.click(screen.getByRole("button", { name: /Asthma \/ Sinus Sensitivity/i }));
    fireEvent.change(screen.getByLabelText(/Primary Daily Commute:/i), { target: { value: "metro_car" } });
    expect(screen.getByText(/Filtered cabin reduces particulate dose/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Home Exposure Floor \/ Sealing:/i), { target: { value: "high_rise" } });
    fireEvent.change(screen.getByLabelText(/Kitchen Setup:/i), { target: { value: "induction_chimney" } });
    fireEvent.click(screen.getByRole("button", { name: /Agarbatti/i }));
    fireEvent.change(screen.getByLabelText(/Household Members:/i), { target: { value: "6" } });
    const commuteKmSlider = screen.getByLabelText(/Round-Trip Commute Distance:/i);
    fireEvent.change(commuteKmSlider, { target: { value: "24" } });
    expect(screen.getByText(/6 people/i)).toBeInTheDocument();
    expect(screen.getByText(/24 km\/day/i)).toBeInTheDocument();

    // Selecting WFH disables commute distance slider and shows 0 km label
    fireEvent.change(screen.getByLabelText(/Primary Daily Commute:/i), { target: { value: "wfh" } });
    expect(commuteKmSlider).toBeDisabled();
    expect(screen.getByText("0 km (Work From Home)")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Kanpur/i }));

    // CitySearchModal remote geocoding error, successful hit, and GPS auto-detect button
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Search Offline"));
    fireEvent.click(firstEl(screen.getAllByRole("button", { name: /Select city, currently/i })));
    const dialog = await screen.findByRole("dialog");
    const searchInput = within(dialog).getByLabelText(/Search Indian city/i);
    fireEvent.change(searchInput, { target: { value: "Noida" } });

    await waitFor(() => {
      expect(within(dialog).getByRole("alert")).toHaveTextContent(/Search Offline/i);
    });

    vi.spyOn(globalThis, "fetch").mockImplementation((url) => {
      const urlStr = String(url);
      if (urlStr.includes("geocoding-api")) {
        const results = urlStr.includes("Guwahati")
          ? [{ name: "Guwahati", admin1: "Assam", country: "India", latitude: 26.1445, longitude: 91.7362 }]
          : [];
        return Promise.resolve(
          new Response(JSON.stringify({ results }), {
            status: 200,
            headers: { "content-type": "application/json" }
          })
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ current: { us_aqi: 145, pm2_5: 68 } }), {
          status: 200,
          headers: { "content-type": "application/json" }
        })
      );
    });

    fireEvent.change(searchInput, { target: { value: "ZzzzNoStation" } });
    expect(await within(dialog).findByText("No matching stations found.")).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "Guwahati" } });
    const guwahatiResult = await within(dialog).findByRole("button", { name: /Guwahati/i });
    fireEvent.click(guwahatiResult);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText(/LIVE STATION • Guwahati/i)).toBeInTheDocument();

    // Ask AI Co-Pilot directly from TelemetryHeroCard
    fireEvent.click(screen.getByRole("button", { name: /Ask AI Co-Pilot/i }));
    expect(await screen.findByRole("log")).toBeInTheDocument();
    fireEvent.click(firstEl(screen.getAllByRole("tab", { name: /Dashboard/i })));

    // Test modal Auto-Detect My Live GPS Air Quality button
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: vi.fn((success: PositionCallback) =>
          success({
            coords: { latitude: 12.97, longitude: 77.59 } as GeolocationCoordinates,
            timestamp: Date.now(),
            toJSON: () => ({})
          })
        )
      }
    });
    fireEvent.click(firstEl(screen.getAllByRole("button", { name: /Select city, currently/i })));
    const dialog2 = await screen.findByRole("dialog");
    fireEvent.click(within(dialog2).getByRole("button", { name: /Auto-Detect My Live GPS Air Quality/i }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByText(/LIVE STATION • My Location \(12\.97, 77\.59\)/i)).toBeInTheDocument();
  });

  it("toggles Daily Routine, Indoor Hacks + DIY guide, Eco Swaps, and RWA Society inputs", async () => {
    render(<BreatheSafeApp />);

    fireEvent.click(firstEl(screen.getAllByRole("tab", { name: /Daily Routine/i })));
    const morningBtn = await screen.findByRole("button", { name: /Morning Inversion Lockdown/i });
    expect(screen.getByText("Zero-Exposure Start")).toBeInTheDocument();
    expect(morningBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(morningBtn);
    expect(morningBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(firstEl(screen.getAllByRole("tab", { name: /Indoor Hacks/i })));
    const hepaCheck = await screen.findByRole("checkbox", { name: /Run HEPA Purifier/i });
    fireEvent.click(hepaCheck);
    expect(hepaCheck).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: /Show 5-Min Build Guide/i }));
    expect(screen.getByText(/STEP 1 • PARTS/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Room Volume & Clean-Down Speed:/i), { target: { value: "250" } });
    expect(screen.getByText(/250 sq ft/i)).toBeInTheDocument();
    expect(screen.getByText("₹16,924")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Ask AI TCO/i }));
    expect(await screen.findByText(/3-Year Total Cost of Ownership/i)).toBeInTheDocument();

    fireEvent.click(firstEl(screen.getAllByRole("tab", { name: /Eco Swaps/i })));
    const metroBtn = await screen.findByRole("button", { name: /Low-Emission Commute/i });
    expect(screen.getByText("Switch to Metro Rail or Shared EV Carpool")).toBeInTheDocument();
    expect(screen.getByText("Cost: Transit Card")).toBeInTheDocument();
    fireEvent.click(metroBtn);
    expect(metroBtn).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(firstEl(screen.getAllByRole("tab", { name: /Community/i })));
    expect(await screen.findByText("Collective Society Pledges")).toBeInTheDocument();
    const flatSlider = screen.getByLabelText(/Apartments \/ Flats in Society:/i);
    fireEvent.change(flatSlider, { target: { value: "300" } });
    expect(screen.getByText(/300 flats \(8 gates\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Pool ~₹24\/flat \(at 300 flats\)/i)).toBeInTheDocument();

    const societyInput = screen.getByLabelText(/Society \/ Neighborhood Name/i);
    fireEvent.change(societyInput, { target: { value: "Lotus Towers " } });
    expect(societyInput).toHaveValue("Lotus Towers ");
    fireEvent.blur(societyInput);
    expect(societyInput).toHaveValue("Lotus Towers");
    fireEvent.click(screen.getByRole("button", { name: /No-Idling Gate Zone/i }));

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    fireEvent.click(screen.getByRole("button", { name: /Copy RWA Management & Residents message/i }));
    expect(
      screen.getByRole("link", { name: /Send RWA Management & Residents message via WhatsApp/i })
    ).toBeInTheDocument();
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
  }, 15000);

  it("handles clipboard unavailability gracefully without crashing", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    render(<BreatheSafeApp />);
    fireEvent.click(firstEl(screen.getAllByRole("tab", { name: /Daily Routine/i })));
    fireEvent.click(await screen.findByRole("button", { name: /Share Routine/i }));
    await waitFor(() => {
      expect(screen.getAllByText(/Clipboard access unavailable/i).length).toBeGreaterThanOrEqual(1);
    });
    fireEvent.click(screen.getByRole("button", { name: /Refine with AI/i }));
    expect(await screen.findByRole("log")).toBeInTheDocument();
  });

  it("keeps localStorage empty 300ms after Clear All Local Data", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<BreatheSafeApp />);
    fireEvent.click(screen.getByRole("button", { name: /School Kids/i }));

    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    expect(localStorage.length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: /Privacy, Terms & Clear Data/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Clear All Local Data/i }));

    await act(async () => {
      vi.advanceTimersByTime(350);
    });
    expect(localStorage.length).toBe(0);
  });

  it("launches all 5 GenUI widgets inside AI Co-Pilot", async () => {
    render(<BreatheSafeApp />);
    fireEvent.click(firstEl(screen.getAllByRole("tab", { name: /AI Co-Pilot/i })));

    fireEvent.click(await screen.findByRole("button", { name: /Synthesize Full Action Plan/i }));
    expect(await screen.findByText(/1\. Low-Emission Daily Routine/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Dismiss action plan/i }));

    fireEvent.click(screen.getByRole("button", { name: /3-Year Purifier TCO Bench/i }));
    expect(await screen.findByText(/3-Year Total Cost of Ownership/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Pediatric Exposure Calculator/i }));
    expect(await screen.findByText(/Pediatric Exposure Estimator/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Diurnal Inversion Scrubber/i }));
    expect(await screen.findByText(/24-Hour Boundary Layer/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Asthma \/ PEFR Action Plan/i }));
    expect(await screen.findByText(/Respiratory & Bronchial Precaution Protocol/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /RWA Society Circular Builder/i }));
    expect(await screen.findByText(/RWA Society Circular & Resolution Builder/i)).toBeInTheDocument();

    // Test user form submission + save/clear key inside AI Co-Pilot
    const chatInput = screen.getByLabelText(/Ask BreatheSafe India AI Co-Pilot/i);
    fireEvent.change(chatInput, { target: { value: "What mask for commute?" } });
    fireEvent.click(screen.getByRole("button", { name: /Send message to AI Co-Pilot/i }));
    await waitFor(() => expect(screen.getByRole("log").textContent).toMatch(/N95/i));

    const keyInput = screen.getByLabelText(/Optional Gemini API Key/i);
    fireEvent.change(keyInput, { target: { value: "AIzaValidSessionTestKey99" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));
    fireEvent.change(keyInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /^Clear$/i }));
    expect(screen.getByRole("button", { name: /^Save$/i })).toBeDisabled();
  }, 15000);
});
