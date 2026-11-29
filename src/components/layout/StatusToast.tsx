import React from "react";
import { CheckCircle2 } from "lucide-react";

/** Props accepted by `StatusToast`. */
export interface StatusToastProps {
  /** Ephemeral status notification text, or `null` when idle. */
  readonly message: string | null;
}

/**
 * Accessible status live region paired with a floating visual toast banner.
 *
 * @param props - Current toast notification message or `null`.
 * @returns Screen-reader live region and optional floating toast banner.
 */
export const StatusToast = React.memo(function StatusToast({
  message
}: StatusToastProps): React.ReactElement {
  return (
    <>
      <div role="status" aria-live="polite" className="sr-only">
        {message ?? ""}
      </div>
      {message && (
        <div
          aria-hidden="true"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-surface/95 border border-teal-500/60 text-xs font-semibold text-zinc-100 shadow-2xl flex items-center gap-2 backdrop-blur-xl"
        >
          <CheckCircle2 size={14} className="text-teal-300 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}
    </>
  );
});
