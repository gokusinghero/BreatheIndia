import React, { useCallback } from "react";
import { Bot, Loader2, Send, Sparkles } from "lucide-react";
import { UI_INPUT_FIELD, UI_PRIMARY_BUTTON, UI_TEAL_BADGE } from "../../constants/uiClasses";
import { useAi, useTelemetry } from "../../context/BreatheSafeContext";
import { MAX_CHAT_INPUT_LENGTH } from "../../services/geminiClient";
import { sanitizeLiveInput } from "../../utils/security";
import { SectionCard } from "../common/SectionCard";
import { ActionPlanCard } from "./ActionPlanCard";
import { ApiKeyBar } from "./ApiKeyBar";
import { ChatMessageList } from "./ChatMessageList";
import { GenUIStudioSection } from "./GenUIStudioSection";

/**
 * AI Atmospheric Co-Pilot tab featuring optional BYOK Gemini live chat, custom 4-pillar plan
 * synthesis, and embedded GenUI interactive decision tools.
 *
 * @returns AI Co-Pilot tab panel element.
 */
export default function AiCopilotTab(): React.ReactElement {
  const telemetry = useTelemetry();
  const ai = useAi();
  const { setCustomActionPlan, handleSendMessage, handleGenerateCustomPlan } = ai;

  const handleDismissPlan = useCallback(() => setCustomActionPlan(null), [setCustomActionPlan]);
  const handleTriggerWidget = useCallback(
    (prompt: string) => {
      void handleSendMessage(prompt);
    },
    [handleSendMessage]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void handleSendMessage();
    },
    [handleSendMessage]
  );

  return (
    <div id="panel-ai" role="tabpanel" aria-labelledby="tab-ai" className="space-y-6">
      <SectionCard ariaLabelledBy="ai-copilot-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className={UI_TEAL_BADGE}>
              {ai.apiKey ? "Live Gemini Co-Pilot Active" : "Offline Atmospheric Engine"}
            </span>
            <h2 id="ai-copilot-heading" className="font-display text-xl md:text-2xl font-bold text-white mt-2 flex items-center gap-2">
              <Bot size={20} className="text-teal-300" aria-hidden="true" />
              <span>BreatheSafe India AI Co-Pilot</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => void handleGenerateCustomPlan()}
            disabled={ai.isGeneratingPlan}
            className={`px-4 py-2 flex items-center gap-1.5 ${UI_PRIMARY_BUTTON}`}
          >
            {ai.isGeneratingPlan ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles size={14} aria-hidden="true" />
            )}
            <span>Synthesize Full Action Plan</span>
          </button>
        </div>

        <ApiKeyBar
          inputKey={ai.inputKey}
          setInputKey={ai.setInputKey}
          apiKey={ai.apiKey}
          onSaveKey={ai.handleSaveKey}
        />

        {ai.customActionPlan && (
          <ActionPlanCard plan={ai.customActionPlan} onDismiss={handleDismissPlan} />
        )}

        <ChatMessageList messages={ai.messages} aiLoading={ai.aiLoading} cityName={telemetry.city.name} />

        <form onSubmit={handleSubmit} className="flex gap-2">
          <label htmlFor="ai-copilot-input" className="sr-only">
            Ask BreatheSafe India AI Co-Pilot
          </label>
          <input
            id="ai-copilot-input"
            type="text"
            value={ai.promptInput}
            maxLength={MAX_CHAT_INPUT_LENGTH}
            onChange={(e) => ai.setPromptInput(sanitizeLiveInput(e.target.value, MAX_CHAT_INPUT_LENGTH))}
            placeholder="Ask about child masks, DIY purifiers, asthma alerts, or society circulars..."
            className={`flex-1 px-4 py-2.5 text-sm ${UI_INPUT_FIELD}`}
          />
          <button
            type="submit"
            disabled={ai.aiLoading}
            aria-label="Send message to AI Co-Pilot"
            className={`px-4 py-2.5 flex items-center gap-1.5 ${UI_PRIMARY_BUTTON}`}
          >
            <Send size={14} aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>

        <GenUIStudioSection onTriggerWidget={handleTriggerWidget} />
      </SectionCard>
    </div>
  );
}
