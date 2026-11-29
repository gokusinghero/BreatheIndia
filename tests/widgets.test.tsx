import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AsthmaRiskWidget } from "../src/components/widgets/AsthmaRiskWidget";
import { DiurnalInversionWidget } from "../src/components/widgets/DiurnalInversionWidget";
import { PediatricExposureWidget } from "../src/components/widgets/PediatricExposureWidget";
import { PurifierBenchWidget } from "../src/components/widgets/PurifierBenchWidget";
import { RwaResolutionWidget } from "../src/components/widgets/RwaResolutionWidget";
import { DEFAULT_RWA_PLEDGES, INITIAL_AIR_DATA } from "../src/data/defaults";
import { computeRwaMetrics } from "../src/utils/rwaMetrics";

describe("GenUI Interactive Decision Widgets", () => {
  it("renders PurifierBenchWidget with room area and 3-year TCO values", () => {
    render(<PurifierBenchWidget roomSqFt={180} />);
    expect(screen.getByText(/180 sq ft bedroom/i)).toBeInTheDocument();
    expect(screen.getByText(/DIY Exhaust Fan \+ HEPA H13/i)).toBeInTheDocument();
  });

  it("recalculates PediatricExposureWidget on child age and transit mode changes", () => {
    render(<PediatricExposureWidget pm25={165} cityName="Delhi NCR" />);
    fireEvent.change(screen.getByLabelText(/Child Age:/i), { target: { value: "4" } });
    expect(screen.getByText(/Child Age: 4 yrs/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Open Auto \/ Scooter/i }));
    expect(screen.getByRole("button", { name: /Open Auto \/ Scooter/i })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: /Metro Rail/i }));
    expect(screen.getByRole("button", { name: /Metro Rail/i })).toHaveAttribute("aria-pressed", "true");
  });

  it("scrubs DiurnalInversionWidget across solar ventilation and smog inversion slots", () => {
    const { rerender } = render(<DiurnalInversionWidget trend={INITIAL_AIR_DATA.trend} />);
    const slider = screen.getByLabelText(/Scrub time of day/i);
    fireEvent.change(slider, { target: { value: "0" } });
    expect(screen.getByText(/Keep Sealed/i)).toBeInTheDocument();
    fireEvent.change(slider, { target: { value: "5" } });
    expect(screen.getByText("9 PM")).toBeInTheDocument();

    // Shrinking trend array clamps slot index cleanly instead of reading out of bounds
    rerender(<DiurnalInversionWidget trend={INITIAL_AIR_DATA.trend.slice(0, 2)} />);
    expect(screen.getByText("9 AM")).toBeInTheDocument();
    expect(slider).toHaveValue("1");

    fireEvent.change(slider, { target: { value: "1" } });
    rerender(<DiurnalInversionWidget trend={INITIAL_AIR_DATA.trend} />);
    fireEvent.change(slider, { target: { value: "3" } });
    expect(screen.getByText(/Vent 15–20m/i)).toBeInTheDocument();

    render(<DiurnalInversionWidget trend={[]} />);
    expect(screen.getAllByText(/Vent 15–20m/i).length).toBeGreaterThanOrEqual(2);
  });

  it("renders AsthmaRiskWidget emergency styling cleanly for moderate vs severe AQI", () => {
    const { rerender } = render(<AsthmaRiskWidget aqi={150} cityName="Bengaluru" />);
    expect(screen.getByText(/Severe Emergency Alert \(150 AQI\)/)).toHaveClass("text-zinc-300");

    rerender(<AsthmaRiskWidget aqi={360} cityName="Delhi NCR" />);
    expect(screen.getByText(/Severe Emergency Alert \(360 AQI\)/)).toHaveClass("text-rose-200");
  });

  it("toggles RwaResolutionWidget actions, edits society name, and copies circular", () => {
    const setSocietyName = vi.fn();
    const onCopy = vi.fn();
    const rwaMetrics = computeRwaMetrics(120, DEFAULT_RWA_PLEDGES);
    render(
      <RwaResolutionWidget
        societyName="Green Meadow"
        setSocietyName={setSocietyName}
        rwaMetrics={rwaMetrics}
        copiedId={null}
        onCopy={onCopy}
      />
    );

    const sweepBtn = screen.getByRole("button", { name: /Ban Dry Sweeping/i });
    fireEvent.click(sweepBtn);
    expect(sweepBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(screen.getByRole("button", { name: /No Gate Idling/i }));
    fireEvent.click(screen.getByRole("button", { name: /Copy Circular/i }));
    expect(onCopy).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText(/Society Name for Circular/i), { target: { value: "Sunrise RWA" } });
    expect(setSocietyName).toHaveBeenCalledWith("Sunrise RWA");

    // Empty societyName + deselecting all actions exercises fallback phrasing
    render(
      <RwaResolutionWidget
        societyName=""
        setSocietyName={setSocietyName}
        rwaMetrics={rwaMetrics}
        copiedId={null}
        onCopy={onCopy}
      />
    );
    const sweepButtons = screen.getAllByRole("button", { name: /Ban Dry Sweeping/i });
    const heaterButtons = screen.getAllByRole("button", { name: /Guard Electric Heaters/i });
    const secondSweep = sweepButtons[1];
    const secondHeater = heaterButtons[1];
    if (!secondSweep || !secondHeater) throw new Error("Expected second RWA widget buttons");
    fireEvent.click(secondSweep);
    fireEvent.click(secondHeater);
    expect(screen.getByText(/Notice to Residents.*clean-air measures/i)).toBeInTheDocument();
  });
});
