import React from "react";
import { Sliders } from "lucide-react";
import { UI_PILL_ACTIVE } from "../../constants/uiClasses";

const SIM_MIN_AQI = 40;
const SIM_MAX_AQI = 480;
const SIM_STEP_AQI = 5;

const AQI_PRESETS = Object.freeze([
  { label: "Good (45)", val: 45 },
  { label: "Poor (185)", val: 185 },
  { label: "Very Unhealthy (275)", val: 275 },
  { label: "Severe+ (420)", val: 420 }
]);

/** Props accepted by `SmogSimulatorBar`. */
export interface SmogSimulatorBarProps {
  /** Current simulated US AQI level. */
  readonly simulatedAQI: number;
  /** Callback updating the simulated US AQI level. */
  readonly onChangeSimulatedAQI: (aqi: number) => void;
}

/**
 * Interactive AQI simulator bar allowing users to stress-test recommendations across GRAP bands.
 *
 * @param props - Current simulated AQI value and slider/preset change callback.
 * @returns Interactive smog simulator panel element.
 */
export const SmogSimulatorBar = React.memo(function SmogSimulatorBar({
  simulatedAQI,
  onChangeSimulatedAQI
}: SmogSimulatorBarProps): React.ReactElement {
  return (
    <div className="p-4 rounded-2xl bg-canvas/90 border border-teal-500/40 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="sim-aqi-slider" className="text-xs font-semibold text-teal-200 flex items-center gap-1.5">
          <Sliders size={14} aria-hidden="true" />
          <span>Interactive AQI Stress-Tester: {simulatedAQI} AQI</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {AQI_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChangeSimulatedAQI(preset.val)}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border cursor-pointer ${
                simulatedAQI === preset.val
                  ? UI_PILL_ACTIVE
                  : "bg-elevated border-zinc-700 text-zinc-300 hover:text-white"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
      <input
        id="sim-aqi-slider"
        type="range"
        min={SIM_MIN_AQI}
        max={SIM_MAX_AQI}
        step={SIM_STEP_AQI}
        value={simulatedAQI}
        aria-valuetext={`${simulatedAQI} AQI`}
        onChange={(e) => onChangeSimulatedAQI(Number(e.target.value))}
        className="w-full accent-teal-400 cursor-pointer"
      />
    </div>
  );
});
