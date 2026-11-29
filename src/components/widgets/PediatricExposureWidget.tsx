import React, { useState } from "react";
import { Baby } from "lucide-react";
import {
  N95_FILTER_RETENTION,
  N95_RETENTION_PCT,
  SCIENTIFIC_CONSTANTS
} from "../../constants/scientific";
import { UI_PILL_ACTIVE, UI_WIDGET_CONTAINER } from "../../constants/uiClasses";

const CHILD_AGE_MIN = 2;
const CHILD_AGE_MAX = 16;
const CHILD_AGE_DEFAULT = 8;
const PEDIATRIC_BASE_DOSE = 0.55;
const PEDIATRIC_VENT_SLOPE = 1.45;
const AGE_VENT_SCALE = 0.04;

const DEFAULT_PEDIATRIC_MODE = { id: "school_bus", label: "School Bus", mult: 1.15 } as const;

const PEDIATRIC_MODES = Object.freeze([
  { id: "open_auto", label: "Open Auto / Scooter", mult: 1.45 },
  DEFAULT_PEDIATRIC_MODE,
  { id: "metro_ev", label: "Metro Rail", mult: 0.72 }
]);

/** Props accepted by `PediatricExposureWidget`. */
export interface PediatricExposureWidgetProps {
  /** Ambient PM2.5 concentration in µg/m³. */
  readonly pm25: number;
  /** Active monitoring city display name. */
  readonly cityName: string;
}

/**
 * Interactive pediatric inhalation calculator accounting for higher child breathing rate per kg.
 *
 * @param props - Ambient PM2.5 reading and active city name.
 * @returns Pediatric exposure estimator widget element.
 */
export const PediatricExposureWidget = React.memo(function PediatricExposureWidget({
  pm25,
  cityName
}: PediatricExposureWidgetProps): React.ReactElement {
  const [age, setAge] = useState(CHILD_AGE_DEFAULT);
  const [modeId, setModeId] = useState("school_bus");
  const mode = PEDIATRIC_MODES.find((m) => m.id === modeId) ?? DEFAULT_PEDIATRIC_MODE;

  const ageFactor = Math.max(PEDIATRIC_BASE_DOSE, PEDIATRIC_VENT_SLOPE - (age - CHILD_AGE_MIN) * AGE_VENT_SCALE);
  const unmaskedDose = +((pm25 * mode.mult * ageFactor / SCIENTIFIC_CONSTANTS.UG_TO_MG) * SCIENTIFIC_CONSTANTS.ADULT_TIDAL_VOLUME_M3_DAY).toFixed(2);
  const n95Dose = +(unmaskedDose * N95_FILTER_RETENTION).toFixed(2);

  return (
    <div className={`${UI_WIDGET_CONTAINER} space-y-3`}>
      <p className="text-xs font-bold text-teal-200 flex items-center gap-1.5">
        <Baby size={14} aria-hidden="true" />
        <span>Pediatric Exposure Estimator ({cityName} • {pm25} µg/m³)</span>
      </p>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <label htmlFor="pediatric-age-slider" className="text-zinc-300">
            Child Age: {age} yrs
          </label>
          <span className="font-mono text-amber-300">Dose factor: {ageFactor.toFixed(2)}x/kg</span>
        </div>
        <input
          id="pediatric-age-slider"
          type="range"
          min={CHILD_AGE_MIN}
          max={CHILD_AGE_MAX}
          value={age}
          aria-valuetext={`${age} years old`}
          onChange={(e) => setAge(Number(e.target.value))}
          className="w-full accent-teal-400 cursor-pointer"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PEDIATRIC_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={modeId === m.id}
            onClick={() => setModeId(m.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              modeId === m.id
                ? UI_PILL_ACTIVE
                : "bg-surface border-zinc-700 text-zinc-300"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/30">
          <p className="text-zinc-300">Unmasked Intake</p>
          <p className="font-mono font-bold text-rose-200">{unmaskedDose} mg/day</p>
        </div>
        <div className="p-2.5 rounded-xl bg-teal-950/60 border border-teal-500/40">
          <p className="text-zinc-300">With Child N95 Seal</p>
          <p className="font-mono font-bold text-teal-200">{n95Dose} mg/day (-{N95_RETENTION_PCT}%)</p>
        </div>
      </div>
    </div>
  );
});
