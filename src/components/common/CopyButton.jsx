import React from "react";
import { Check, Copy } from "lucide-react";

/**
 * Shared copy-to-clipboard button with visual Check/Copy icon feedback.
 * @param {object} props
 * @param {boolean} [props.copied=false]
 * @param {() => void} props.onClick
 * @param {string} [props.label="Copy"]
 * @param {string} [props.copiedLabel="Copied!"]
 * @param {string} [props.ariaLabel]
 * @param {string} [props.className=""]
 */
export default function CopyButton({
  copied = false,
  onClick,
  label = "Copy",
  copiedLabel = "Copied!",
  ariaLabel,
  className = ""
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${className}`.trim()}
    >
      {copied ? (
        <Check size={13} className="text-teal-300 shrink-0" aria-hidden="true" />
      ) : (
        <Copy size={13} className="shrink-0" aria-hidden="true" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
