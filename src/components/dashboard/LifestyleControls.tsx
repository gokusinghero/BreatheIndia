import React from "react";
import { Flame } from "lucide-react";
import { SCIENTIFIC_CONSTANTS } from "../../constants/scientific";
import { UI_INPUT_FIELD } from "../../constants/uiClasses";
import { COMMUTE_OPTIONS, HOME_OPTIONS } from "../../data/defaults";
import type { CommuteMode, CookingStyle, HomeType, LifestyleProfile } from "../../types/household";

const COOKING_OPTIONS: readonly { readonly id: CookingStyle; readonly label: string }[] = [
  { id: "gas_tadka", label: "Gas + Open Tadka" },
  { id: "induction_chimney", label: "Pre-Draft Chimney / Induction" }
];
const COMMUTE_STEP_KM = 2;

function parseCommuteMode(value: string): CommuteMode {
  return COMMUTE_OPTIONS.find((opt) => opt.id === value)?.id ?? "auto_bus";
}

function parseHomeType(value: string): HomeType {
  return HOME_OPTIONS.find((opt) => opt.id === value)?.id ?? "ground_roadside";
}

function parseCookingStyle(value: string): CookingStyle {
  return COOKING_OPTIONS.find((opt) => opt.id === value)?.id ?? "gas_tadka";
}

/** Props accepted by `LifestyleControls`. */
export interface LifestyleControlsProps {
  /** Current household lifestyle profile state. */
  readonly lifestyle: LifestyleProfile;
  /** React state setter updating the household lifestyle profile. */
  readonly setLifestyle: React.Dispatch<React.SetStateAction<LifestyleProfile>>;
  /** Guidance note describing exposure for the active commute mode. */
  readonly commuteNote: string;
}

/**
 * Household size, commute mode/distance, building infiltration, and kitchen emission selectors.
 *
 * @param props - Current lifestyle profile, state updater, and commute guidance note.
 * @returns Interactive household lifestyle form controls.
 */
export const LifestyleControls = React.memo(function LifestyleControls({
  lifestyle,
  setLifestyle,
  commuteNote
}: LifestyleControlsProps): React.ReactElement {
  const isWfh = lifestyle.commuteMode === "wfh";
  const commuteDisplay = isWfh ? "0 km (Work From Home)" : `${lifestyle.commuteKm} km/day`;
  const selectCls = `w-full px-3 py-2 text-xs ${UI_INPUT_FIELD}`;
  const updateField = <K extends keyof LifestyleProfile>(key: K, val: LifestyleProfile[K]): void => {
    setLifestyle((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <label htmlFor="family-size-slider" className="text-zinc-300">Household Members:</label>
          <span className="font-mono font-bold text-teal-200">{lifestyle.familySize} people</span>
        </div>
        <input
          id="family-size-slider"
          type="range"
          min={SCIENTIFIC_CONSTANTS.MIN_FAMILY_SIZE}
          max={SCIENTIFIC_CONSTANTS.MAX_FAMILY_SIZE}
          value={lifestyle.familySize}
          aria-valuetext={`${lifestyle.familySize} people`}
          onChange={(e) => updateField("familySize", Number(e.target.value))}
          className="w-full accent-teal-400 cursor-pointer"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="commute-mode-select" className="block text-xs text-zinc-300">Primary Daily Commute:</label>
        <select
          id="commute-mode-select"
          value={lifestyle.commuteMode}
          onChange={(e) => updateField("commuteMode", parseCommuteMode(e.target.value))}
          className={selectCls}
        >
          {COMMUTE_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <p className="text-[11px] text-zinc-300">{commuteNote}</p>
      </div>

      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <label htmlFor="commute-km-slider" className="text-zinc-300">Round-Trip Commute Distance:</label>
          <span className="font-mono font-bold text-teal-200">{commuteDisplay}</span>
        </div>
        <input
          id="commute-km-slider"
          type="range"
          min={SCIENTIFIC_CONSTANTS.MIN_COMMUTE_KM}
          max={SCIENTIFIC_CONSTANTS.MAX_COMMUTE_KM}
          step={COMMUTE_STEP_KM}
          disabled={isWfh}
          value={lifestyle.commuteKm}
          aria-valuetext={isWfh ? "0 km, Work From Home" : `${lifestyle.commuteKm} km per day`}
          onChange={(e) => updateField("commuteKm", Number(e.target.value))}
          className="w-full accent-teal-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="home-type-select" className="block text-xs text-zinc-300">Home Exposure Floor / Sealing:</label>
        <select
          id="home-type-select"
          value={lifestyle.homeType}
          onChange={(e) => updateField("homeType", parseHomeType(e.target.value))}
          className={selectCls}
        >
          {HOME_OPTIONS.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="cooking-style-select" className="block text-xs text-zinc-300 mb-1">Kitchen Setup:</label>
          <select
            id="cooking-style-select"
            value={lifestyle.cookingStyle}
            onChange={(e) => updateField("cookingStyle", parseCookingStyle(e.target.value))}
            className={`w-full px-2.5 py-2 text-xs ${UI_INPUT_FIELD}`}
          >
            {COOKING_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
          </select>
        </div>
        <div className="flex flex-col justify-end">
          <button
            type="button"
            aria-pressed={lifestyle.burnsIncense}
            onClick={() => updateField("burnsIncense", !lifestyle.burnsIncense)}
            className={`flex items-center justify-between px-2.5 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
              lifestyle.burnsIncense ? "bg-amber-950/60 border-amber-500/40 text-amber-200" : "bg-elevated border-zinc-700 text-zinc-300"
            }`}
          >
            <span className="flex items-center gap-1"><Flame size={13} aria-hidden="true" /><span>Agarbatti</span></span>
            <span className="font-mono text-[11px]">{lifestyle.burnsIncense ? "ON" : "OFF"}</span>
          </button>
        </div>
      </div>
    </>
  );
});
