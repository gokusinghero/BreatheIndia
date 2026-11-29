/**
 * Granular React Context providers isolating Telemetry, Preferences, AI Co-Pilot, and UI state.
 */

import React, { createContext, useContext } from "react";
import { useBreatheSafeState, type UiShellState } from "../hooks/useBreatheSafeState";
import type { AiCopilotState } from "../hooks/useAiCopilot";
import type { AirTelemetryState } from "../hooks/useAirTelemetry";
import type { HouseholdPreferencesState } from "../hooks/useHouseholdPreferences";

const TelemetryContext = createContext<AirTelemetryState | null>(null);
const PreferencesContext = createContext<HouseholdPreferencesState | null>(null);
const AiContext = createContext<AiCopilotState | null>(null);
const UiContext = createContext<UiShellState | null>(null);

/** Props accepted by `BreatheSafeProvider`. */
export interface BreatheSafeProviderProps {
  /** Descendant React subtree consuming BreatheSafe contexts. */
  readonly children: React.ReactNode;
}

/**
 * Provides four granular contexts (Telemetry, Preferences, Ai, Ui) so keystrokes
 * or toggles inside one domain do not trigger unnecessary re-renders across tabs.
 *
 * @param props - Component props containing descendant React nodes.
 * @returns Nested context provider tree wrapping `children`.
 */
export function BreatheSafeProvider({ children }: BreatheSafeProviderProps): React.ReactElement {
  const { telemetry, prefs, ai, ui } = useBreatheSafeState();
  return (
    <TelemetryContext.Provider value={telemetry}>
      <PreferencesContext.Provider value={prefs}>
        <AiContext.Provider value={ai}>
          <UiContext.Provider value={ui}>{children}</UiContext.Provider>
        </AiContext.Provider>
      </PreferencesContext.Provider>
    </TelemetryContext.Provider>
  );
}

/**
 * Read live air quality telemetry, active city, GPS, and simulator controls from context.
 *
 * @returns Active `AirTelemetryState` slice.
 */
export function useTelemetry(): AirTelemetryState {
  const ctx = useContext(TelemetryContext);
  if (!ctx) throw new Error("useTelemetry must be used within BreatheSafeProvider");
  return ctx;
}

/**
 * Read household profile, indoor hacks, eco-swaps, RWA pledges, and derived metrics from context.
 *
 * @returns Active `HouseholdPreferencesState` slice.
 */
export function usePreferences(): HouseholdPreferencesState {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within BreatheSafeProvider");
  return ctx;
}

/**
 * Read session-only Gemini API key, conversation log, and custom action plan state from context.
 *
 * @returns Active `AiCopilotState` slice.
 */
export function useAi(): AiCopilotState {
  const ctx = useContext(AiContext);
  if (!ctx) throw new Error("useAi must be used within BreatheSafeProvider");
  return ctx;
}

/**
 * Read active tab, modal dialogs, toast notifications, clipboard helpers, and reset actions from context.
 *
 * @returns Active `UiShellState` slice.
 */
export function useUi(): UiShellState {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used within BreatheSafeProvider");
  return ctx;
}
