import React from "react";
import { DEFAULT_SOCIETY_FALLBACK, MAX_SOCIETY_NAME_LENGTH } from "../../constants/scientific";
import { UI_INPUT_FIELD } from "../../constants/uiClasses";
import { sanitizeLiveInput, sanitizeText } from "../../utils/security";

/** Props accepted by `SocietyNameInput`. */
export interface SocietyNameInputProps {
  /** Input element `id` linked to its `<label>`. */
  readonly id: string;
  /** Controlled society name string. */
  readonly value: string;
  /** Callback invoked with sanitized input or normalized fallback on blur. */
  readonly onChange: (nextValue: string) => void;
  /** Visible label text displayed above the text input. */
  readonly label?: string;
  /** Placeholder example shown when the input is empty. */
  readonly placeholder?: string;
  /** Optional wrapper container classes. */
  readonly className?: string;
}

/**
 * Controlled RWA / residential society input that preserves spaces while typing
 * and normalizes whitespace on blur.
 *
 * @param props - Input id, controlled value, change callback, and optional label metadata.
 * @returns Labeled residential society text input element.
 */
export const SocietyNameInput = React.memo(function SocietyNameInput({
  id,
  value,
  onChange,
  label = "Society / Neighborhood Name",
  placeholder = "e.g., Rosewood Enclave",
  className = ""
}: SocietyNameInputProps): React.ReactElement {
  return (
    <div className={`space-y-1.5 ${className}`.trim()}>
      <label htmlFor={id} className="block text-xs font-semibold text-zinc-200">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={MAX_SOCIETY_NAME_LENGTH}
        onChange={(e) => onChange(sanitizeLiveInput(e.target.value, MAX_SOCIETY_NAME_LENGTH))}
        onBlur={(e) =>
          onChange(
            sanitizeText(e.target.value, MAX_SOCIETY_NAME_LENGTH) || DEFAULT_SOCIETY_FALLBACK
          )
        }
        placeholder={placeholder}
        className={`w-full px-3.5 py-2.5 text-sm ${UI_INPUT_FIELD}`}
      />
    </div>
  );
});
