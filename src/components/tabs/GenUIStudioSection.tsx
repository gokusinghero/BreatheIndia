import React from "react";
import { LayoutGrid } from "lucide-react";
import { UI_PRIMARY_BUTTON } from "../../constants/uiClasses";

const GENUI_WIDGET_SHORTCUTS = Object.freeze([
  { id: "purifier", label: "3-Year Purifier TCO Bench", prompt: "Compare purifier DIY filter 3-year cost" },
  { id: "pediatric", label: "Pediatric Exposure Calculator", prompt: "What mask should my kids wear for school?" },
  { id: "diurnal", label: "Diurnal Inversion Scrubber", prompt: "When is the safest time window to open windows?" },
  { id: "asthma", label: "Asthma / PEFR Action Plan", prompt: "Asthma and breathing precautions for seniors today" },
  { id: "rwa", label: "RWA Society Circular Builder", prompt: "Generate an RWA society guard heater circular" }
]);

/** Props accepted by `GenUIStudioSection`. */
export interface GenUIStudioSectionProps {
  /** Callback triggering an AI chat turn pre-seeded with a widget prompt. */
  readonly onTriggerWidget: (prompt: string) => void;
}

/**
 * Interactive Generative UI widget studio shortcuts mounted inside AI Co-Pilot.
 *
 * @param props - Shortcut trigger callback.
 * @returns Widget launcher button group element.
 */
export const GenUIStudioSection = React.memo(function GenUIStudioSection({
  onTriggerWidget
}: GenUIStudioSectionProps): React.ReactElement {
  return (
    <div className="pt-4 border-t border-zinc-800 space-y-2.5">
      <p className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
        <LayoutGrid size={14} className="text-teal-300" aria-hidden="true" />
        <span>Launch Interactive Decision Widget Directly</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {GENUI_WIDGET_SHORTCUTS.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => onTriggerWidget(w.prompt)}
            className={`px-3 py-1.5 font-semibold ${UI_PRIMARY_BUTTON}`}
          >
            {w.label}
          </button>
        ))}
      </div>
    </div>
  );
});
