/**
 * Pure message formatting and live-Gemini / offline dispatch helpers for `useAiCopilot`.
 */

import { buildAiContextSummary } from "../services/aiAdvisor";
import { callGeminiModels } from "../services/geminiClient";
import { buildOfflineAtmosphericReply } from "../services/offlineAdvisor";
import type { ChatMessage, WidgetType } from "../types/ai";
import { sanitizeText } from "../utils/security";
import { toContextSummaryParams, toOfflineReplyParams } from "./aiCopilotTypes";
import type { AirTelemetryState } from "./useAirTelemetry";
import type { HouseholdPreferencesState } from "./useHouseholdPreferences";

export {
  toActionPlanParams,
  toContextSummaryParams,
  toOfflineReplyParams,
  type AiCopilotState
} from "./aiCopilotTypes";

const RECENT_HISTORY_LIMIT = 4;
const HISTORY_MSG_MAX_LEN = 240;
const OFFLINE_REPLY_DELAY_MS = 80;
let nextMsgCounter = 0;

/**
 * Generate a unique deterministic React key identifier for chat messages.
 *
 * @param prefix - Role or message category prefix.
 * @returns Unique monotonic message identifier string.
 */
export function nextMessageId(prefix: string): string {
  nextMsgCounter += 1;
  return `${prefix}-${nextMsgCounter}`;
}

/**
 * Build the initial assistant welcome message bound to the active city.
 *
 * @param cityName - Active monitoring city display name.
 * @returns Welcome `ChatMessage` entry.
 */
export function createWelcomeMessage(cityName: string): ChatMessage {
  return {
    id: nextMessageId("welcome"),
    role: "assistant",
    text: `Namaste! I am BreatheSafe India Co-Pilot. Your station is synced to ${cityName}. Ask about morning routines, pediatric exposure, DIY purifiers, asthma precautions, or building RWA circulars.`
  };
}

/**
 * Format the most recent conversation turns for bounded Gemini prompt context.
 *
 * @param messages - Full conversation message history.
 * @returns Newline-delimited bounded history snippet.
 */
export function buildRecentHistory(messages: readonly ChatMessage[]): string {
  return messages
    .slice(-RECENT_HISTORY_LIMIT)
    .map((m) => `${m.role}: ${sanitizeText(m.text, HISTORY_MSG_MAX_LEN)}`)
    .join("\n");
}

/**
 * Dispatch a Gemini request when an API key is present, returning reply text and abort status.
 *
 * @param params - Key, state slices, conversation history, query, signal, and toast callback.
 * @returns Object containing sanitized reply text (or `null`) and abort status.
 */
export async function tryLiveGeminiReply(params: {
  trimmedKey: string;
  telemetry: AirTelemetryState;
  prefs: HouseholdPreferencesState;
  historyText: string;
  userMsg: string;
  signal: AbortSignal;
  showToast: (msg: string) => void;
}): Promise<{ text: string | null; aborted: boolean }> {
  const contextSummary = buildAiContextSummary(toContextSummaryParams(params.telemetry, params.prefs));
  const result = await callGeminiModels(params.trimmedKey, contextSummary, params.historyText, params.userMsg, {
    signal: params.signal
  });
  if (result.aborted || params.signal.aborted) return { text: null, aborted: true };
  if (result.text) return { text: result.text, aborted: false };
  if (result.rateLimited) params.showToast("AI rate limit reached; using offline Atmospheric Engine.");
  else if (result.errorStatus) params.showToast(`Gemini API returned ${result.errorStatus}; using offline Atmospheric Engine.`);
  return { text: null, aborted: false };
}

/**
 * Execute live Gemini lookup (if key present) or schedule deterministic offline reply fallback.
 *
 * @param params - Dispatch inputs, mutable state refs, timer ref, and reply callback.
 * @returns Nothing.
 */
export async function dispatchCopilotReply(params: {
  trimmedKey: string;
  telemetry: AirTelemetryState;
  prefs: HouseholdPreferencesState;
  historyText: string;
  userMsg: string;
  widgetIntent: WidgetType | null;
  controller: AbortController;
  showToast: (msg: string) => void;
  fallbackTimerRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>;
  onReply: (text: string, widget: WidgetType | null) => void;
  onAborted: () => void;
}): Promise<void> {
  if (params.trimmedKey) {
    const live = await tryLiveGeminiReply({
      trimmedKey: params.trimmedKey,
      telemetry: params.telemetry,
      prefs: params.prefs,
      historyText: params.historyText,
      userMsg: params.userMsg,
      signal: params.controller.signal,
      showToast: params.showToast
    });
    if (live.aborted) {
      params.onAborted();
      return;
    }
    const replyText = live.text;
    if (replyText) {
      params.onReply(replyText, params.widgetIntent);
      return;
    }
  }

  params.fallbackTimerRef.current = setTimeout(() => {
    if (params.controller.signal.aborted) return;
    const reply = buildOfflineAtmosphericReply(
      toOfflineReplyParams(params.userMsg, params.telemetry, params.prefs)
    );
    params.onReply(reply, params.widgetIntent);
  }, OFFLINE_REPLY_DELAY_MS);
}
