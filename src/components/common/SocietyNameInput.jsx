import React from "react";
import { MAX_SOCIETY_NAME_LENGTH } from "../../utils/rwaMetrics.js";
import { sanitizeLiveInput, sanitizeText } from "../../utils/security.js";

/**
 * Shared controlled RWA / Society name input with live sanitization and blur trimming.
 * @param {object} props
 * @param {string} props.id
 * @param {string} props.value
 * @param {(updater: string | ((prev: string) => string)) => void} props.onChange
 * @param {string} [props.label="Society or RWA Name"]
 * @param {string} [props.placeholder="Enter Society / RWA Name"]
 * @param {string} [props.className=""]
 */
export default function SocietyNameInput({
  id,
  value,
  onChange,
  label = "Society or RWA Name",
  placeholder = "Enter Society / RWA Name",
  className = ""
}) {
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="text"
        maxLength={MAX_SOCIETY_NAME_LENGTH}
        value={value}
        onChange={(e) => onChange(sanitizeLiveInput(e.target.value, MAX_SOCIETY_NAME_LENGTH))}
        onBlur={() => onChange((prev) => sanitizeText(prev, MAX_SOCIETY_NAME_LENGTH))}
        placeholder={placeholder}
        className={`text-xs px-3.5 py-2 bg-[#1C2320] border border-zinc-800 rounded-xl text-zinc-100 placeholder-zinc-400 outline-none focus:border-emerald-400 ${className}`.trim()}
      />
    </div>
  );
}
