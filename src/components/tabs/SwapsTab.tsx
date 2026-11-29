import type React from "react";
import { ArrowRight, CheckCircle2, Leaf } from "lucide-react";
import { UI_ELEVATED_CARD, UI_PILL_ACTIVE, UI_TEAL_BADGE } from "../../constants/uiClasses";
import { usePreferences } from "../../context/BreatheSafeContext";
import { ECO_SWAPS_DATA } from "../../data/swapsAndHacks";
import { SectionCard } from "../common/SectionCard";

/**
 * Eco Swaps tab translating household habit changes into measurable PM2.5 and CO₂ reductions.
 *
 * @returns Eco swaps tab panel element.
 */
export default function SwapsTab(): React.ReactElement {
  const prefs = usePreferences();

  return (
    <div id="panel-swaps" role="tabpanel" aria-labelledby="tab-swaps" className="space-y-6">
      <SectionCard ariaLabelledBy="eco-swaps-heading" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className={UI_TEAL_BADGE}>
              High-Impact Emission Reductions
            </span>
            <h2 id="eco-swaps-heading" className="font-display text-xl md:text-2xl font-bold text-white mt-2 flex items-center gap-2">
              <Leaf size={20} className="text-teal-300" aria-hidden="true" />
              <span>Personal &amp; Neighborhood Eco-Swaps</span>
            </h2>
            <p className="text-xs text-zinc-300 mt-1">
              Toggle low-emission switches to quantify direct PM2.5 lung relief and monthly CO₂ avoided.
            </p>
          </div>

          <div className="flex gap-3">
            <div className="px-4 py-2 rounded-2xl bg-teal-950/60 border border-teal-500/40 text-center">
              <p className="text-[11px] text-zinc-300">Monthly CO₂ Saved</p>
              <p className="font-display text-xl font-bold text-teal-200">{prefs.metrics.totalCo2SavedMonth} kg</p>
            </div>
            <div className={`px-4 py-2 ${UI_ELEVATED_CARD} text-center`}>
              <p className="text-[11px] text-zinc-300">PM2.5 Relief</p>
              <p className="font-display text-xl font-bold text-zinc-100">-{prefs.metrics.totalSwapPmDrop} µg/m³</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ECO_SWAPS_DATA.map((swap) => {
            const adopted = prefs.adoptedSwaps.includes(swap.id);

            return (
              <div
                key={swap.id}
                className={`p-4 md:p-5 rounded-2xl border transition-all space-y-3 ${
                  adopted ? "bg-teal-950/35 border-teal-500/45" : "bg-elevated border-zinc-800 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-teal-200">{swap.category}</span>
                    <h3 className="font-display font-bold text-sm text-white">
                      {swap.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    aria-pressed={adopted}
                    aria-label={`${adopted ? "Adopted" : "Adopt"} ${swap.category}`}
                    onClick={() => prefs.toggleSwap(swap.id)}
                    className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 border shrink-0 cursor-pointer transition-colors ${
                      adopted
                        ? UI_PILL_ACTIVE
                        : "bg-canvas border-zinc-700 text-zinc-200 hover:border-teal-500"
                    }`}
                  >
                    <CheckCircle2 size={12} aria-hidden="true" />
                    <span>{adopted ? "Adopted" : "Adopt"}</span>
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-canvas border border-zinc-800 text-xs flex flex-wrap items-center gap-1.5">
                  <span className="text-rose-200">
                    <span className="sr-only">Replace: </span>
                    {swap.from}
                  </span>
                  <ArrowRight size={13} className="text-teal-300 shrink-0" aria-hidden="true" />
                  <span className="text-teal-200 font-semibold">
                    <span className="sr-only">With: </span>
                    {swap.to}
                  </span>
                </div>

                <p className="text-xs text-zinc-200 leading-relaxed">{swap.why}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono">
                  <span className="text-teal-200">{swap.impactBadge}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-canvas border border-zinc-700 text-zinc-200">
                      Cost: {swap.cost}
                    </span>
                    <span className="text-amber-200">{swap.rupeeDeltaMonth}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
