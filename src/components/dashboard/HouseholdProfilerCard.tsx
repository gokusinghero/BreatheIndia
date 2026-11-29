import React from "react";
import { Baby, HeartHandshake, Stethoscope, Users } from "lucide-react";
import { UI_SURFACE_CARD, UI_TEAL_BADGE } from "../../constants/uiClasses";
import type { LifestyleProfile, PersonalMetrics } from "../../types/household";
import { LifestyleControls } from "./LifestyleControls";

/** Props accepted by `HouseholdProfilerCard`. */
export interface HouseholdProfilerCardProps {
  /** Current household vulnerability, commute, and kitchen profile. */
  readonly lifestyle: LifestyleProfile;
  /** State setter updating the household lifestyle profile. */
  readonly setLifestyle: React.Dispatch<React.SetStateAction<LifestyleProfile>>;
  /** Computed household exposure and avoided PM2.5/CO2 metrics. */
  readonly metrics: PersonalMetrics;
}

const VULNERABILITY_TOGGLES: readonly {
  readonly key: "hasKids" | "hasSeniors" | "hasAsthma";
  readonly label: string;
  readonly icon: typeof Baby;
}[] = [
  { key: "hasKids", label: "School Kids (1.5x dose/kg)", icon: Baby },
  { key: "hasSeniors", label: "Seniors (60+ yrs)", icon: HeartHandshake },
  { key: "hasAsthma", label: "Asthma / Sinus Sensitivity", icon: Stethoscope }
];

/**
 * Interactive household vulnerability, commute, home permeability, and kitchen profiler card.
 *
 * @param props - Lifestyle profile state, setter, and computed exposure summary metrics.
 * @returns Accessible household profiler `<section>` element.
 */
export const HouseholdProfilerCard = React.memo(function HouseholdProfilerCard({
  lifestyle,
  setLifestyle,
  metrics
}: HouseholdProfilerCardProps): React.ReactElement {
  return (
    <section
      aria-labelledby="profiler-heading"
      className={`p-6 ${UI_SURFACE_CARD} space-y-5 flex flex-col justify-between`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="profiler-heading" className="font-display font-bold text-zinc-100 flex items-center gap-2">
            <Users size={16} className="text-teal-300" aria-hidden="true" />
            <span>Personalize Household</span>
          </h2>
          <span className={UI_TEAL_BADGE}>
            Live Math
          </span>
        </div>

        <fieldset className="space-y-2 border-0 p-0 m-0">
          <legend className="text-xs font-semibold text-zinc-300 mb-1.5">Vulnerability Factors</legend>
          <div className="grid grid-cols-1 gap-2">
            {VULNERABILITY_TOGGLES.map((item) => {
              const Icon = item.icon;
              const active = lifestyle[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLifestyle((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? "bg-teal-950/70 border-teal-500/50 text-teal-100"
                      : "bg-elevated border-zinc-800 text-zinc-300 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon size={14} aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <span className="font-mono text-[11px]">{active ? "YES" : "NO"}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <LifestyleControls
          lifestyle={lifestyle}
          setLifestyle={setLifestyle}
          commuteNote={metrics.commuteObj.note}
        />
      </div>

      <div className="p-3.5 rounded-2xl bg-canvas/90 border border-zinc-800 space-y-1">
        <p className="text-[11px] font-mono uppercase text-zinc-300">Direct Impact Summary</p>
        <p className="text-xs text-zinc-200">
          Your family avoids{" "}
          <span className="font-mono font-bold text-teal-300">{metrics.familyPm25AvoidedMgDay} mg PM2.5/day</span> (
          {metrics.winterFamilyPm25Grams} g/winter) and{" "}
          <span className="font-mono font-bold text-teal-300">{metrics.totalCo2SavedMonth} kg CO₂/mo</span>.
        </p>
      </div>
    </section>
  );
});
