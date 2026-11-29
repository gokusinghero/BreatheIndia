import React from "react";
import { Sparkles, X } from "lucide-react";
import type { CustomActionPlan } from "../../types/ai";

/** Props accepted by `ActionPlanCard`. */
export interface ActionPlanCardProps {
  /** Synthesized 4-pillar clean-air action plan object. */
  readonly plan: CustomActionPlan;
  /** Callback dismissing the rendered action plan card. */
  readonly onDismiss: () => void;
}

/**
 * Displays synthesized 4-pillar custom action plan with clean dismiss control.
 *
 * @param props - Action plan fields and dismiss handler.
 * @returns Action plan summary card element.
 */
export const ActionPlanCard = React.memo(function ActionPlanCard({
  plan,
  onDismiss
}: ActionPlanCardProps): React.ReactElement {
  return (
    <div className="p-5 rounded-2xl bg-gradient-to-br from-teal-950/60 to-canvas border border-teal-500/40 space-y-3 text-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-[11px] font-mono text-teal-200 flex items-center gap-1">
            <Sparkles size={12} aria-hidden="true" /> {plan.source}
          </p>
          <h3 className="font-display font-bold text-base text-white">{plan.headline}</h3>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss action plan"
          className="p-1.5 rounded-xl bg-elevated hover:bg-zinc-800 text-zinc-200 cursor-pointer flex items-center gap-1"
        >
          <X size={14} aria-hidden="true" />
          <span className="sr-only">Dismiss</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-zinc-200">
        <div className="p-3 rounded-xl bg-surface/90 border border-zinc-800">
          <p className="font-bold text-teal-200 mb-1">1. Low-Emission Daily Routine</p>
          <p>{plan.routine}</p>
        </div>
        <div className="p-3 rounded-xl bg-surface/90 border border-zinc-800">
          <p className="font-bold text-teal-200 mb-1">2. Indoor Air Hack</p>
          <p>{plan.indoorHack}</p>
        </div>
        <div className="p-3 rounded-xl bg-surface/90 border border-zinc-800">
          <p className="font-bold text-teal-200 mb-1">3. Sustainable Swap</p>
          <p>{plan.ecoSwap}</p>
        </div>
        <div className="p-3 rounded-xl bg-surface/90 border border-zinc-800">
          <p className="font-bold text-teal-200 mb-1">4. Direct Measurable Impact</p>
          <p>{plan.directImpact}</p>
        </div>
      </div>
    </div>
  );
});
