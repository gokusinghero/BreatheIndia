/**
 * Top-level state orchestrator composing telemetry, household preferences,
 * AI co-pilot, UI modals, clipboard feedback, and privacy reset.
 */

import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STORAGE_PREFIX } from "../constants/scientific";
import type { TabId } from "../types/telemetry";
import { clearAllStored } from "../utils/storage";
import { useAiCopilot, type AiCopilotState } from "./useAiCopilot";
import { useAirTelemetry, type AirTelemetryState } from "./useAirTelemetry";
import { cancelAndSuppressStorageWrites } from "./useDebouncedStorage";
import { useHouseholdPreferences, type HouseholdPreferencesState } from "./useHouseholdPreferences";

const TOAST_DURATION_MS = 3200;
const COPY_FEEDBACK_MS = 2500;

/** Shell navigation, modal visibility, toast, clipboard, and reset actions. */
export interface UiShellState {
  /** Currently active top-level navigation tab. */
  readonly activeTab: TabId;
  /** Setter updating the active navigation tab. */
  readonly setActiveTab: React.Dispatch<React.SetStateAction<TabId>>;
  /** Whether the city search modal dialog is open. */
  readonly isSearchOpen: boolean;
  /** Setter toggling the city search modal dialog. */
  readonly setIsSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  /** Whether the privacy and architecture modal dialog is open. */
  readonly isPrivacyOpen: boolean;
  /** Setter toggling the privacy modal dialog. */
  readonly setIsPrivacyOpen: React.Dispatch<React.SetStateAction<boolean>>;
  /** Identifier of the most recently copied item for inline feedback, or `null`. */
  readonly copiedId: string | null;
  /** Transient toast notification message, or `null`. */
  readonly toastMsg: string | null;
  /** Display a transient toast notification for 3.2 seconds. */
  readonly showToast: (msg: string) => void;
  /** Copy text to the system clipboard and display inline/toast confirmation. */
  readonly copyToClipboard: (text: string, id: string, feedback?: string) => Promise<void>;
  /** Clear persisted preferences, telemetry cache, and session AI state. */
  readonly handleClearAllData: () => void;
  /** Switch to the AI Co-Pilot tab and immediately dispatch a topic prompt. */
  readonly askAiWithTopic: (topic: string) => void;
}

/** Combined application state slices provided via BreatheSafeContext. */
export interface BreatheSafeAppState {
  /** Live air quality telemetry and city selection state slice. */
  readonly telemetry: AirTelemetryState;
  /** Household profile, indoor protections, eco-swaps, and RWA metrics slice. */
  readonly prefs: HouseholdPreferencesState;
  /** Session-only AI Co-Pilot chat and custom action plan slice. */
  readonly ai: AiCopilotState;
  /** Shell navigation, modals, toast, clipboard, and reset actions slice. */
  readonly ui: UiShellState;
}

/**
 * Compose telemetry, household preferences, AI co-pilot, and UI shell state.
 *
 * @returns Combined `BreatheSafeAppState` object with four memoized domain slices.
 */
export function useBreatheSafeState(): BreatheSafeAppState {
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string): void => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), TOAST_DURATION_MS);
  }, []);

  const copyToClipboard = useCallback(
    async (text: string, id: string, feedback?: string): Promise<void> => {
      try {
        if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
          throw new Error("Clipboard API unavailable");
        }
        await navigator.clipboard.writeText(text);
        setCopiedId(id);
        showToast(feedback ?? "Copied to clipboard");
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => setCopiedId(null), COPY_FEEDBACK_MS);
      } catch {
        showToast("Clipboard access unavailable or denied. Please copy manually.");
      }
    },
    [showToast]
  );

  const telemetry = useAirTelemetry(showToast);
  const prefs = useHouseholdPreferences(telemetry.city, telemetry.effectiveAirData, telemetry.safestWindowLabel);
  const ai = useAiCopilot(telemetry, prefs, showToast);

  const { resetTelemetry } = telemetry;
  const { resetPreferences } = prefs;
  const { resetAiState, handleSendMessage } = ai;

  const handleClearAllData = useCallback((): void => {
    cancelAndSuppressStorageWrites();
    clearAllStored(STORAGE_PREFIX);
    resetTelemetry();
    resetPreferences();
    resetAiState();
    setActiveTab("dashboard");
    showToast("Cleared all saved preferences, telemetry cache, and session key.");
  }, [resetTelemetry, resetPreferences, resetAiState, showToast]);

  const askAiWithTopic = useCallback(
    (topic: string): void => {
      setActiveTab("ai");
      void handleSendMessage(topic);
    },
    [handleSendMessage]
  );

  const ui: UiShellState = useMemo(
    () => ({
      activeTab, setActiveTab, isSearchOpen, setIsSearchOpen, isPrivacyOpen, setIsPrivacyOpen,
      copiedId, toastMsg, showToast, copyToClipboard, handleClearAllData, askAiWithTopic
    }),
    [activeTab, isSearchOpen, isPrivacyOpen, copiedId, toastMsg, showToast, copyToClipboard, handleClearAllData, askAiWithTopic]
  );

  return useMemo(() => ({ telemetry, prefs, ai, ui }), [telemetry, prefs, ai, ui]);
}
