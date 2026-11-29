/**
 * Hook managing session-only AI Co-Pilot conversation, GenUI widgets, and custom action plans.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_CITY } from "../data/cities";
import { synthesizeCustomActionPlan } from "../services/aiAdvisor";
import { MAX_CHAT_INPUT_LENGTH } from "../services/geminiClient";
import { detectGenWidgetIntent } from "../services/offlineAdvisor";
import type { ChatMessage, CustomActionPlan, WidgetType } from "../types/ai";
import { sanitizeText } from "../utils/security";
import {
  buildRecentHistory,
  createWelcomeMessage,
  dispatchCopilotReply,
  nextMessageId
} from "./aiCopilotHelpers";
import { toActionPlanParams, type AiCopilotState } from "./aiCopilotTypes";
import { useAiKeyState } from "./useAiKeyState";
import type { AirTelemetryState } from "./useAirTelemetry";
import type { HouseholdPreferencesState } from "./useHouseholdPreferences";

export type { AiCopilotState } from "./aiCopilotTypes";

/**
 * Manage session-only Gemini API key, multi-turn AI Co-Pilot chat, GenUI widgets, and custom plans.
 *
 * @param telemetry - Active air quality telemetry state slice.
 * @param prefs - Active household preferences state slice.
 * @param showToast - Callback used to display transient toast notifications.
 * @returns AI Co-Pilot chat, key management, and custom action plan state/actions.
 */
export function useAiCopilot(
  telemetry: AirTelemetryState,
  prefs: HouseholdPreferencesState,
  showToast: (msg: string) => void
): AiCopilotState {
  const { apiKey, inputKey, setInputKey, handleSaveKey, resetKeyState } = useAiKeyState(showToast);
  const [messages, setMessages] = useState<readonly ChatMessage[]>(() => [
    createWelcomeMessage(telemetry.city.name)
  ]);
  const [promptInput, setPromptInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [customActionPlan, setCustomActionPlan] = useState<CustomActionPlan | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  const telemetryRef = useRef(telemetry);
  const prefsRef = useRef(prefs);
  const promptInputRef = useRef(promptInput);
  const messagesRef = useRef(messages);
  const chatAbortRef = useRef<AbortController | null>(null);
  const planAbortRef = useRef<AbortController | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    telemetryRef.current = telemetry;
    prefsRef.current = prefs;
    promptInputRef.current = promptInput;
    messagesRef.current = messages;
  }, [telemetry, prefs, promptInput, messages]);

  const abortInFlight = useCallback((): void => {
    chatAbortRef.current?.abort();
    planAbortRef.current?.abort();
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  useEffect(() => abortInFlight, [abortInFlight]);

  const appendAssistantReply = useCallback((text: string, widget: WidgetType | null): void => {
    setMessages((prev) => [...prev, { id: nextMessageId("assistant"), role: "assistant", text, widget }]);
    setAiLoading(false);
  }, []);

  const handleSendMessage = useCallback(
    async (overrideText?: string): Promise<void> => {
      const userMsg = sanitizeText(overrideText ?? promptInputRef.current, MAX_CHAT_INPUT_LENGTH);
      if (!userMsg) return;
      chatAbortRef.current?.abort();
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
      const controller = new AbortController();
      chatAbortRef.current = controller;

      const historyText = buildRecentHistory(messagesRef.current);
      setMessages((prev) => [...prev, { id: nextMessageId("user"), role: "user", text: userMsg }]);
      if (!overrideText) setPromptInput("");
      setAiLoading(true);

      await dispatchCopilotReply({
        trimmedKey: apiKey.trim(),
        telemetry: telemetryRef.current,
        prefs: prefsRef.current,
        historyText,
        userMsg,
        widgetIntent: detectGenWidgetIntent(userMsg),
        controller,
        showToast,
        fallbackTimerRef,
        onReply: appendAssistantReply,
        onAborted: () => setAiLoading(false)
      });
    },
    [apiKey, appendAssistantReply, showToast]
  );

  const handleGenerateCustomPlan = useCallback(async (): Promise<void> => {
    planAbortRef.current?.abort();
    const controller = new AbortController();
    planAbortRef.current = controller;
    setIsGeneratingPlan(true);
    try {
      const plan = await synthesizeCustomActionPlan(toActionPlanParams(telemetryRef.current, prefsRef.current), apiKey, {
        signal: controller.signal, onFallback: showToast
      });
      if (!controller.signal.aborted) setCustomActionPlan(plan);
    } finally {
      if (!controller.signal.aborted) setIsGeneratingPlan(false);
    }
  }, [apiKey, showToast]);

  const resetAiState = useCallback((): void => {
    abortInFlight();
    resetKeyState();
    setAiLoading(false);
    setIsGeneratingPlan(false);
    setPromptInput("");
    setCustomActionPlan(null);
    setMessages([createWelcomeMessage(DEFAULT_CITY.name)]);
  }, [abortInFlight, resetKeyState]);

  return useMemo(
    () => ({
      apiKey, inputKey, setInputKey, messages, promptInput, setPromptInput, aiLoading,
      customActionPlan, setCustomActionPlan, isGeneratingPlan, handleSaveKey,
      handleSendMessage, handleGenerateCustomPlan, resetAiState
    }),
    [
      apiKey, inputKey, setInputKey, messages, promptInput, aiLoading, customActionPlan,
      isGeneratingPlan, handleSaveKey, handleSendMessage, handleGenerateCustomPlan, resetAiState
    ]
  );
}
