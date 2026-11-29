import React from "react";
import { Check } from "lucide-react";
import type { RoutineBlock } from "../../types/household";

/** Props accepted by `RoutineBlockItem`. */
export interface RoutineBlockItemProps {
  /** Daily defense schedule block metadata and impact badges. */
  readonly block: RoutineBlock;
  /** Whether the user has checked off this routine block. */
  readonly done: boolean;
  /** Toggle callback invoked with the block identifier. */
  readonly onToggle: (id: string) => void;
}

/**
 * Memoized single routine block card displaying schedule window, category pill, and impact metrics.
 *
 * @param props - Routine block metadata, completion state, and toggle callback.
 * @returns Single daily routine block card element.
 */
export const RoutineBlockItem = React.memo(function RoutineBlockItem({
  block,
  done,
  onToggle
}: RoutineBlockItemProps): React.ReactElement {
  const titleId = `routine-title-${block.id}`;
  return (
    <div
      className={`p-4 md:p-5 rounded-2xl border transition-all flex items-start gap-4 ${
        done ? "bg-teal-950/35 border-teal-500/45" : "bg-elevated border-zinc-800 hover:border-zinc-700"
      }`}
    >
      <button
        type="button"
        aria-pressed={done}
        aria-labelledby={titleId}
        onClick={() => onToggle(block.id)}
        className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition-colors cursor-pointer ${
          done ? "bg-teal-700 border-teal-400 text-white" : "bg-canvas border-zinc-600 text-transparent"
        }`}
      >
        <Check size={14} aria-hidden="true" />
      </button>

      <div className="flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-teal-200">{block.time}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-canvas text-zinc-200 border border-zinc-700">
              {block.category}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-950/70 text-teal-200 border border-teal-500/40">
              {block.directImpact}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-canvas text-amber-200 border border-amber-500/40">
              {block.emissionImpact}
            </span>
          </div>
        </div>
        <h3 id={titleId} className="font-display font-bold text-base text-zinc-100">
          {block.title}
        </h3>
        <p className="text-xs md:text-sm text-zinc-200">{block.action}</p>
        <p className="text-xs text-zinc-300">{block.why}</p>
      </div>
    </div>
  );
});
