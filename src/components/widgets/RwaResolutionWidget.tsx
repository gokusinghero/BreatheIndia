import React, { useState } from "react";
import { Building2 } from "lucide-react";
import {
  DEFAULT_RWA_WIDGET_ACTIONS,
  RWA_FALLBACK_AUDIENCE,
  RWA_WIDGET_ACTION_OPTIONS
} from "../../constants/scientific";
import { UI_PILL_ACTIVE, UI_WIDGET_CONTAINER } from "../../constants/uiClasses";
import type { RwaMetrics } from "../../types/household";
import { CopyButton } from "../common/CopyButton";
import { SocietyNameInput } from "../common/SocietyNameInput";

/** Props accepted by `RwaResolutionWidget`. */
export interface RwaResolutionWidgetProps {
  /** User-entered residential society name. */
  readonly societyName: string;
  /** Callback updating the society name. */
  readonly setSocietyName: (name: string) => void;
  /** Computed collective RWA pollution and CO2 prevention metrics. */
  readonly rwaMetrics: RwaMetrics;
  /** Currently copied item identifier for copy-button feedback, or `null`. */
  readonly copiedId: string | null;
  /** Clipboard copy callback. */
  readonly onCopy: (text: string, id: string, feedback?: string) => void;
}

/**
 * Interactive RWA society circular builder allowing management committees to compose
 * customizable multi-resolution notices.
 *
 * @param props - Society name state, RWA metrics, and copy handlers.
 * @returns Interactive RWA resolution builder widget element.
 */
export const RwaResolutionWidget = React.memo(function RwaResolutionWidget({
  societyName,
  setSocietyName,
  rwaMetrics,
  copiedId,
  onCopy
}: RwaResolutionWidgetProps): React.ReactElement {
  const [selected, setSelected] = useState<string[]>([...DEFAULT_RWA_WIDGET_ACTIONS]);

  const toggleAction = (action: string): void => {
    setSelected((prev) => (prev.includes(action) ? prev.filter((item) => item !== action) : [...prev, action]));
  };

  const draft = `Notice to ${societyName || RWA_FALLBACK_AUDIENCE} (${rwaMetrics.flatCount} flats): Effective immediately, RWA adopts ${selected.join(", ") || "clean-air measures"} — saving ~${rwaMetrics.totalPmSavedKgMonth} kg PM2.5 and ${rwaMetrics.co2SavedKgMonth} kg CO₂ monthly.`;

  return (
    <div className={`${UI_WIDGET_CONTAINER} space-y-3 text-xs`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold text-teal-200 flex items-center gap-1.5">
          <Building2 size={14} aria-hidden="true" />
          <span>RWA Society Circular &amp; Resolution Builder</span>
        </p>
        <CopyButton
          copied={copiedId === "widget-rwa"}
          label="Copy Circular"
          onClick={() => onCopy(draft, "widget-rwa", "Copied RWA circular to clipboard")}
        />
      </div>

      <SocietyNameInput
        id="widget-rwa-society"
        value={societyName}
        onChange={setSocietyName}
        label="Society Name for Circular"
      />

      <div className="flex flex-wrap gap-1.5">
        {RWA_WIDGET_ACTION_OPTIONS.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={active}
              onClick={() => toggleAction(opt)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                active
                  ? UI_PILL_ACTIVE
                  : "bg-surface border-zinc-700 text-zinc-300"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      <p className="p-2.5 rounded-xl bg-surface border border-zinc-800 text-zinc-200">{draft}</p>
    </div>
  );
});
