/**
 * Session-memory-only Gemini API key state hook (never persisted to browser storage).
 */

import type React from "react";
import { useCallback, useState } from "react";
import { isValidApiKeyFormat } from "../utils/security";

/** Return shape of `useAiKeyState`. */
export interface AiKeyState {
  /** Active validated Gemini API key held strictly in React memory. */
  readonly apiKey: string;
  /** Controlled input field value for entering a Gemini API key. */
  readonly inputKey: string;
  /** State setter updating the controlled API key input value. */
  readonly setInputKey: React.Dispatch<React.SetStateAction<string>>;
  /** Validate and activate (or clear) the ephemeral Gemini API key. */
  readonly handleSaveKey: () => void;
  /** Clear both active and draft API key strings from memory. */
  readonly resetKeyState: () => void;
}

/**
 * Manage ephemeral Gemini API key validation, activation, and clearing in React memory only.
 *
 * @param showToast - Callback used to display transient status toast notifications.
 * @returns Ephemeral API key state and save/reset handlers.
 */
export function useAiKeyState(showToast: (msg: string) => void): AiKeyState {
  const [apiKey, setApiKey] = useState("");
  const [inputKey, setInputKey] = useState("");

  const handleSaveKey = useCallback((): void => {
    const clean = inputKey.trim();
    if (clean && !isValidApiKeyFormat(clean)) {
      showToast("Invalid API key format. Expected a standard Gemini key without spaces.");
      return;
    }
    setApiKey(clean);
    showToast(clean ? "Gemini key active in session memory only (never stored)." : "API key cleared.");
  }, [inputKey, showToast]);

  const resetKeyState = useCallback((): void => {
    setApiKey("");
    setInputKey("");
  }, []);

  return { apiKey, inputKey, setInputKey, handleSaveKey, resetKeyState };
}
