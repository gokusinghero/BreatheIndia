import React from "react";
import { Check, Copy } from "lucide-react";

/** Props accepted by `CopyButton`. */
export interface CopyButtonProps {
  /** Whether the associated item was recently copied. */
  readonly copied: boolean;
  /** Click handler triggering clipboard copy. */
  readonly onClick: () => void;
  /** Visible button text when idle. */
  readonly label?: string;
  /** Visible button text while showing copied feedback. */
  readonly copiedLabel?: string;
  /** Optional explicit accessible button label overriding visible text. */
  readonly ariaLabel?: string;
  /** Optional additional Tailwind classes. */
  readonly className?: string;
}

/**
 * Reusable clipboard copy button with visual/accessible confirmation state.
 *
 * @param props - Copy feedback state, click handler, and optional labels.
 * @returns Accessible copy button element.
 */
export const CopyButton = React.memo(function CopyButton({
  copied,
  onClick,
  label = "Copy",
  copiedLabel = "Copied!",
  ariaLabel,
  className = ""
}: CopyButtonProps): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`px-3 py-1.5 rounded-xl bg-elevated hover:bg-[#1F2C28] border border-zinc-700 text-xs font-semibold text-zinc-100 flex items-center gap-1.5 cursor-pointer transition-colors ${className}`.trim()}
    >
      {copied ? (
        <Check size={13} className="text-teal-300" aria-hidden="true" />
      ) : (
        <Copy size={13} className="text-zinc-300" aria-hidden="true" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
});
