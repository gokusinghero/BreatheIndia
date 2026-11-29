import React, { createContext, useContext, useMemo } from "react";
import { useAirPulseState } from "../hooks/useAirPulseState.js";

const TelemetryContext = createContext(null);
const PreferencesContext = createContext(null);
const AiContext = createContext(null);
const UiContext = createContext(null);

/**
 * Provides BreatheSafe India telemetry, preferences, AI Co-Pilot, and UI state
 * split across focused slice contexts to prevent unnecessary cross-tab re-renders.
 */
export function AirPulseProvider({ children }) {
  const s = useAirPulseState();

  const telemetryValue = useMemo(
    () => ({
      city: s.city,
      setCity: s.setCity,
      loading: s.loading,
      isSimulatingAQI: s.isSimulatingAQI,
      setIsSimulatingAQI: s.setIsSimulatingAQI,
      simulatedAQI: s.simulatedAQI,
      setSimulatedAQI: s.setSimulatedAQI,
      loadCityData: s.loadCityData,
      handleDetectGPS: s.handleDetectGPS,
      resetTelemetry: s.resetTelemetry,
      effectiveAirData: s.effectiveAirData,
      locationProfile: s.locationProfile,
      aqiCategory: s.aqiCategory,
      peakPoint: s.peakPoint,
      safestPoint: s.safestPoint,
      safestWindowLabel: s.safestWindowLabel
    }),
    [
      s.city,
      s.setCity,
      s.loading,
      s.isSimulatingAQI,
      s.setIsSimulatingAQI,
      s.simulatedAQI,
      s.setSimulatedAQI,
      s.loadCityData,
      s.handleDetectGPS,
      s.resetTelemetry,
      s.effectiveAirData,
      s.locationProfile,
      s.aqiCategory,
      s.peakPoint,
      s.safestPoint,
      s.safestWindowLabel
    ]
  );

  const preferencesValue = useMemo(
    () => ({
      lifestyle: s.lifestyle,
      setLifestyle: s.setLifestyle,
      indoorActions: s.indoorActions,
      setIndoorActions: s.setIndoorActions,
      adoptedSwaps: s.adoptedSwaps,
      toggleEcoSwap: s.toggleEcoSwap,
      routineCompleted: s.routineCompleted,
      setRoutineCompleted: s.setRoutineCompleted,
      roomSqFt: s.roomSqFt,
      setRoomSqFt: s.setRoomSqFt,
      societyName: s.societyName,
      setSocietyName: s.setSocietyName,
      flatCount: s.flatCount,
      setFlatCount: s.setFlatCount,
      rwaPledges: s.rwaPledges,
      setRwaPledges: s.setRwaPledges,
      resetPreferences: s.resetPreferences,
      metrics: s.metrics,
      indoorCategory: s.indoorCategory,
      routineBlocks: s.routineBlocks,
      completedRoutineCount: s.completedRoutineCount,
      roomAchStats: s.roomAchStats,
      rwaMetrics: s.rwaMetrics
    }),
    [
      s.lifestyle,
      s.setLifestyle,
      s.indoorActions,
      s.setIndoorActions,
      s.adoptedSwaps,
      s.toggleEcoSwap,
      s.routineCompleted,
      s.setRoutineCompleted,
      s.roomSqFt,
      s.setRoomSqFt,
      s.societyName,
      s.setSocietyName,
      s.flatCount,
      s.setFlatCount,
      s.rwaPledges,
      s.setRwaPledges,
      s.resetPreferences,
      s.metrics,
      s.indoorCategory,
      s.routineBlocks,
      s.completedRoutineCount,
      s.roomAchStats,
      s.rwaMetrics
    ]
  );

  const aiValue = useMemo(
    () => ({
      apiKey: s.apiKey,
      setApiKey: s.setApiKey,
      inputKey: s.inputKey,
      setInputKey: s.setInputKey,
      messages: s.messages,
      promptInput: s.promptInput,
      setPromptInput: s.setPromptInput,
      aiLoading: s.aiLoading,
      handleSendMessage: s.handleSendMessage,
      activeGenWidget: s.activeGenWidget,
      setActiveGenWidget: s.setActiveGenWidget,
      showGenSpec: s.showGenSpec,
      setShowGenSpec: s.setShowGenSpec,
      customAiPlan: s.customAiPlan,
      setCustomAiPlan: s.setCustomAiPlan,
      planLoading: s.planLoading,
      handleGenerateCustomPlan: s.handleGenerateCustomPlan,
      resetAiState: s.resetAiState
    }),
    [
      s.apiKey,
      s.setApiKey,
      s.inputKey,
      s.setInputKey,
      s.messages,
      s.promptInput,
      s.setPromptInput,
      s.aiLoading,
      s.handleSendMessage,
      s.activeGenWidget,
      s.setActiveGenWidget,
      s.showGenSpec,
      s.setShowGenSpec,
      s.customAiPlan,
      s.setCustomAiPlan,
      s.planLoading,
      s.handleGenerateCustomPlan,
      s.resetAiState
    ]
  );

  const uiValue = useMemo(
    () => ({
      isSearchOpen: s.isSearchOpen,
      setIsSearchOpen: s.setIsSearchOpen,
      isPrivacyOpen: s.isPrivacyOpen,
      setIsPrivacyOpen: s.setIsPrivacyOpen,
      activeTab: s.activeTab,
      setActiveTab: s.setActiveTab,
      showDiyGuide: s.showDiyGuide,
      setShowDiyGuide: s.setShowDiyGuide,
      toastMsg: s.toastMsg,
      showToast: s.showToast,
      copiedKey: s.copiedKey,
      copyToClipboard: s.copyToClipboard,
      handleClearAllData: s.handleClearAllData,
      askAiWithTopic: s.askAiWithTopic
    }),
    [
      s.isSearchOpen,
      s.setIsSearchOpen,
      s.isPrivacyOpen,
      s.setIsPrivacyOpen,
      s.activeTab,
      s.setActiveTab,
      s.showDiyGuide,
      s.setShowDiyGuide,
      s.toastMsg,
      s.showToast,
      s.copiedKey,
      s.copyToClipboard,
      s.handleClearAllData,
      s.askAiWithTopic
    ]
  );

  return (
    <TelemetryContext.Provider value={telemetryValue}>
      <PreferencesContext.Provider value={preferencesValue}>
        <AiContext.Provider value={aiValue}>
          <UiContext.Provider value={uiValue}>{children}</UiContext.Provider>
        </AiContext.Provider>
      </PreferencesContext.Provider>
    </TelemetryContext.Provider>
  );
}

/**
 * Access live telemetry, city, AQI category, and diurnal window state.
 */
export function useTelemetry() {
  const ctx = useContext(TelemetryContext);
  if (!ctx) throw new Error("useTelemetry must be used within an AirPulseProvider");
  return ctx;
}

/**
 * Access household preferences, indoor hacks, eco swaps, routine, and RWA metrics.
 */
export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within an AirPulseProvider");
  return ctx;
}

/**
 * Access GenAI Co-Pilot chat, API key, action plan, and GenUI widget state.
 */
export function useAi() {
  const ctx = useContext(AiContext);
  if (!ctx) throw new Error("useAi must be used within an AirPulseProvider");
  return ctx;
}

/**
 * Access modal, tab, toast, clipboard, and navigation UI state.
 */
export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used within an AirPulseProvider");
  return ctx;
}

/**
 * Backward-compatible convenience hook combining all BreatheSafe India slices.
 */
export function useAirPulse() {
  return {
    ...useTelemetry(),
    ...usePreferences(),
    ...useAi(),
    ...useUi()
  };
}
