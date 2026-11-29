import React from "react";
import { Key } from "lucide-react";
import { UI_CANVAS_PANEL, UI_PRIMARY_BUTTON } from "../../constants/uiClasses";
import { MAX_API_KEY_LEN } from "../../utils/securityPatterns";

/** Props accepted by `ApiKeyBar`. */
export interface ApiKeyBarProps {
  /** Controlled draft API key input string. */
  readonly inputKey: string;
  /** Setter updating the controlled draft API key input. */
  readonly setInputKey: React.Dispatch<React.SetStateAction<string>>;
  /** Active validated Gemini API key held in React memory. */
  readonly apiKey: string;
  /** Handler validating and activating or clearing the session API key. */
  readonly onSaveKey: () => void;
}

/**
 * Ephemeral session-memory-only Gemini BYOK input bar.
 *
 * @param props - Controlled key input, active key, and save callback.
 * @returns Session-only API key input bar element.
 */
export const ApiKeyBar = React.memo(function ApiKeyBar({
  inputKey,
  setInputKey,
  apiKey,
  onSaveKey
}: ApiKeyBarProps): React.ReactElement {
  return (
    <div className={`p-3.5 ${UI_CANVAS_PANEL} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
      <div className="flex items-center gap-2 text-xs text-zinc-200">
        <Key size={14} className="text-teal-300 shrink-0" aria-hidden="true" />
        <label htmlFor="gemini-api-key" className="font-semibold">
          Optional Gemini API Key <span className="text-zinc-300 font-normal">(memory only — never saved)</span>
        </label>
      </div>
      <div className="flex items-center gap-2">
        <input
          id="gemini-api-key"
          type="password"
          value={inputKey}
          maxLength={MAX_API_KEY_LEN}
          spellCheck={false}
          onChange={(e) => setInputKey(e.target.value)}
          placeholder="AIza... (optional live mode)"
          autoComplete="off"
          className="px-3 py-1.5 rounded-xl bg-surface border border-zinc-700 text-xs text-zinc-100 placeholder:text-zinc-400 w-52"
        />
        <button
          type="button"
          onClick={onSaveKey}
          disabled={!inputKey.trim() && !apiKey}
          className={`px-3.5 py-1.5 ${UI_PRIMARY_BUTTON}`}
        >
          {apiKey && !inputKey.trim() ? "Clear" : "Save"}
        </button>
      </div>
    </div>
  );
});
