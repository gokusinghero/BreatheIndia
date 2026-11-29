/**
 * Public state interface and telemetry/preference mappers for `useAiCopilot`.
 */

import type React from "react";
import type { ContextSummaryParams } from "../services/aiAdvisor";
import type { ActionPlanParams, OfflineReplyParams } from "../services/offlineAdvisor";
import type { ChatMessage, CustomActionPlan } from "../types/ai";
import type { AirTelemetryState } from "./useAirTelemetry";
import type { HouseholdPreferencesState } from "./useHouseholdPreferences";

/** State and actions exposed by `useAiCopilot`. */
export interface AiCopilotState {
  /** Active validated Gemini API key held in React memory. */
  readonly apiKey: string;
  /** Controlled input value for the optional Gemini key field. */
  readonly inputKey: string;
  /** Setter for the controlled Gemini key input field. */
  readonly setInputKey: React.Dispatch<React.SetStateAction<string>>;
  /** Ordered list of user and assistant chat messages. */
  readonly messages: readonly ChatMessage[];
  /** Controlled chat prompt input value. */
  readonly promptInput: string;
  /** Setter for the controlled chat prompt input. */
  readonly setPromptInput: React.Dispatch<React.SetStateAction<string>>;
  /** True while an AI response or offline synthesis is in progress. */
  readonly aiLoading: boolean;
  /** Latest generated 4-pillar custom action plan, or `null`. */
  readonly customActionPlan: CustomActionPlan | null;
  /** Setter for the custom action plan card state. */
  readonly setCustomActionPlan: React.Dispatch<React.SetStateAction<CustomActionPlan | null>>;
  /** True while generating a 4-pillar custom action plan. */
  readonly isGeneratingPlan: boolean;
  /** Validate and save or clear the session-only Gemini key. */
  readonly handleSaveKey: () => void;
  /** Send a user prompt (or topic chip) to Gemini or the offline Atmospheric Engine. */
  readonly handleSendMessage: (overrideText?: string) => Promise<void>;
  /** Synthesize a personalized 4-pillar clean-air action plan. */
  readonly handleGenerateCustomPlan: () => Promise<void>;
  /** Abort in-flight AI requests and reset chat, plan, loading flags, and session key. */
  readonly resetAiState: () => void;
}

/**
 * Map live telemetry and preference slices to `ContextSummaryParams`.
 *
 * @param t - Active telemetry state slice.
 * @param p - Active household preferences state slice.
 * @returns Context summary parameter object.
 */
export function toContextSummaryParams(t: AirTelemetryState, p: HouseholdPreferencesState): ContextSummaryParams {
  return {
    city: t.city, locationProfile: t.locationProfile, effectiveAirData: t.effectiveAirData,
    aqiCategory: t.aqiCategory, metrics: p.metrics, safestWindowLabel: t.safestWindowLabel,
    lifestyle: p.lifestyle, activeHackNames: p.activeHackNames, activeSwapNames: p.activeSwapNames,
    roomSqFt: p.roomSqFt, roomAchStats: p.roomAchStats, societyName: p.societyName,
    flatCount: p.flatCount, rwaMetrics: p.rwaMetrics
  };
}

/**
 * Map live telemetry and preference slices to `OfflineReplyParams`.
 *
 * @param userMsg - Sanitized user query string.
 * @param t - Active telemetry state slice.
 * @param p - Active household preferences state slice.
 * @returns Offline atmospheric advisor input payload.
 */
export function toOfflineReplyParams(
  userMsg: string,
  t: AirTelemetryState,
  p: HouseholdPreferencesState
): OfflineReplyParams {
  return {
    userMsg, city: t.city, effectiveAirData: t.effectiveAirData, aqiCategory: t.aqiCategory,
    metrics: p.metrics, lifestyle: p.lifestyle, adoptedSwaps: p.adoptedSwaps,
    safestWindowLabel: t.safestWindowLabel, safestPoint: t.safestPoint, peakPoint: t.peakPoint,
    roomSqFt: p.roomSqFt, roomAchStats: p.roomAchStats, societyName: p.societyName,
    flatCount: p.flatCount, rwaMetrics: p.rwaMetrics
  };
}

/**
 * Map live telemetry and preference slices to `ActionPlanParams`.
 *
 * @param t - Active telemetry state slice.
 * @param p - Active household preferences state slice.
 * @returns Custom action plan synthesis input payload.
 */
export function toActionPlanParams(t: AirTelemetryState, p: HouseholdPreferencesState): ActionPlanParams {
  return {
    city: t.city, effectiveAirData: t.effectiveAirData, aqiCategory: t.aqiCategory,
    lifestyle: p.lifestyle, routineBlocks: p.routineBlocks, safestWindowLabel: t.safestWindowLabel,
    roomSqFt: p.roomSqFt, roomAchStats: p.roomAchStats, metrics: p.metrics, societyName: p.societyName
  };
}
