import React from "react";
import { Loader2 } from "lucide-react";
import { UI_CANVAS_PANEL } from "../../constants/uiClasses";
import { usePreferences, useTelemetry, useUi } from "../../context/BreatheSafeContext";
import type { ChatMessage, WidgetType } from "../../types/ai";
import { AsthmaRiskWidget } from "../widgets/AsthmaRiskWidget";
import { DiurnalInversionWidget } from "../widgets/DiurnalInversionWidget";
import { PediatricExposureWidget } from "../widgets/PediatricExposureWidget";
import { PurifierBenchWidget } from "../widgets/PurifierBenchWidget";
import { RwaResolutionWidget } from "../widgets/RwaResolutionWidget";

const ChatWidgetRenderer = React.memo(function ChatWidgetRenderer({
  widget
}: {
  readonly widget: WidgetType;
}): React.ReactElement {
  const telemetry = useTelemetry();
  const prefs = usePreferences();
  const ui = useUi();

  switch (widget) {
    case "purifier":
      return <PurifierBenchWidget roomSqFt={prefs.roomSqFt} />;
    case "pediatric":
      return <PediatricExposureWidget pm25={telemetry.effectiveAirData.pm25} cityName={telemetry.city.name} />;
    case "diurnal":
      return <DiurnalInversionWidget trend={telemetry.effectiveAirData.trend} />;
    case "asthma":
      return <AsthmaRiskWidget aqi={telemetry.effectiveAirData.aqi} cityName={telemetry.city.name} />;
    case "rwa":
      return (
        <RwaResolutionWidget
          societyName={prefs.societyName}
          setSocietyName={prefs.setSocietyName}
          rwaMetrics={prefs.rwaMetrics}
          copiedId={ui.copiedId}
          onCopy={ui.copyToClipboard}
        />
      );
  }
});

/** Props accepted by `ChatMessageList`. */
export interface ChatMessageListProps {
  /** Chronological conversation transcript turns. */
  readonly messages: readonly ChatMessage[];
  /** Whether an AI response is currently loading. */
  readonly aiLoading: boolean;
  /** Active monitoring city name displayed in the loading indicator. */
  readonly cityName: string;
}

/**
 * Accessible live conversation transcript rendering chat turns and embedded GenUI decision widgets.
 *
 * @param props - Conversation messages, loading state, and active city name.
 * @returns Keyboard-scrollable live log container with chat bubbles and widgets.
 */
export const ChatMessageList = React.memo(function ChatMessageList({
  messages,
  aiLoading,
  cityName
}: ChatMessageListProps): React.ReactElement {
  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="AI Co-Pilot conversation log"
      tabIndex={0}
      className={`h-80 overflow-y-auto p-4 ${UI_CANVAS_PANEL} space-y-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400`}
    >
      {messages.map((m) => (
        <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
          <div
            className={`max-w-[85%] p-3.5 rounded-2xl text-xs md:text-sm leading-relaxed ${
              m.role === "user"
                ? "bg-teal-700 text-white"
                : "bg-elevated border border-zinc-800 text-zinc-100"
            }`}
          >
            <p>{m.text}</p>
            {m.role === "assistant" && m.widget && <ChatWidgetRenderer widget={m.widget} />}
          </div>
        </div>
      ))}
      {aiLoading && (
        <div className="flex items-center gap-2 text-xs text-teal-200 px-2">
          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          <span>Analyzing atmospheric telemetry for {cityName}...</span>
        </div>
      )}
    </div>
  );
});
