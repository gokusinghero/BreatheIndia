import type React from "react";
import { useCallback, useMemo } from "react";
import { Bot, Clock, Sparkles } from "lucide-react";
import { classifyTrendSlots, getAQICategory } from "../../constants/aqiBands";
import { UI_PRIMARY_BUTTON, UI_TEAL_BADGE } from "../../constants/uiClasses";
import { usePreferences, useTelemetry, useUi } from "../../context/BreatheSafeContext";
import { CopyButton } from "../common/CopyButton";
import { SectionCard } from "../common/SectionCard";
import { RoutineBlockItem } from "./RoutineBlockItem";

/**
 * Low-emission daily routine tab synchronized to live atmospheric inversion and solar airing windows.
 *
 * @returns Daily routine checklist and 24-hour dispersion window panel.
 */
export default function RoutineTab(): React.ReactElement {
  const telemetry = useTelemetry();
  const prefs = usePreferences();
  const ui = useUi();

  const { setRoutineCompleted } = prefs;
  const handleToggleBlock = useCallback(
    (id: string) => {
      setRoutineCompleted((prev) => ({ ...prev, [id]: !prev[id] }));
    },
    [setRoutineCompleted]
  );

  const doneCount = Object.values(prefs.routineCompleted).filter(Boolean).length;
  const routineSummaryText = useMemo(
    () =>
      `BreatheSafe Daily Routine (${telemetry.city.name} • ${telemetry.effectiveAirData.aqi} AQI):\n` +
      prefs.routineBlocks.map((b) => `• ${b.time}: ${b.title} — ${b.action}`).join("\n"),
    [telemetry.city.name, telemetry.effectiveAirData.aqi, prefs.routineBlocks]
  );

  const trendSlots = useMemo(
    () => classifyTrendSlots(telemetry.effectiveAirData.trend, telemetry.safestPoint, telemetry.peakPoint),
    [telemetry.effectiveAirData.trend, telemetry.safestPoint, telemetry.peakPoint]
  );

  return (
    <div id="panel-routine" role="tabpanel" aria-labelledby="tab-routine" className="space-y-6">
      <SectionCard ariaLabelledBy="routine-main-heading" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className={UI_TEAL_BADGE}>
              Synchronized to {telemetry.city.name} ({telemetry.effectiveAirData.aqi} AQI)
            </span>
            <h2 id="routine-main-heading" className="font-display text-xl md:text-2xl font-bold text-white mt-2">
              Low-Emission Daily Defense Routine
            </h2>
            <p className="text-xs text-zinc-300 mt-1">
              Check off completed blocks to lower your projected dose by {prefs.metrics.exposureDropPct}% ({doneCount}/{prefs.routineBlocks.length} steps active).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <CopyButton
              copied={ui.copiedId === "routine-share"}
              label="Share Routine"
              onClick={() => ui.copyToClipboard(routineSummaryText, "routine-share", "Copied daily routine to clipboard")}
            />
            <button
              type="button"
              onClick={() =>
                ui.askAiWithTopic(`Customize my daily routine in ${telemetry.city.name} at ${telemetry.effectiveAirData.aqi} AQI`)
              }
              className={`px-3.5 py-1.5 flex items-center gap-1.5 ${UI_PRIMARY_BUTTON}`}
            >
              <Bot size={13} aria-hidden="true" />
              <span>Refine with AI</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {prefs.routineBlocks.map((block) => (
            <RoutineBlockItem
              key={block.id}
              block={block}
              done={Boolean(prefs.routineCompleted[block.id])}
              onToggle={handleToggleBlock}
            />
          ))}
        </div>
      </SectionCard>

      <SectionCard ariaLabelledBy="routine-diurnal-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="routine-diurnal-heading" className="font-display font-bold text-zinc-100 flex items-center gap-2">
            <Clock size={16} className="text-teal-300" aria-hidden="true" />
            <span>24-Hour Diurnal Dispersion Windows ({telemetry.city.name})</span>
          </h3>
          <span className="text-xs font-mono text-teal-200">Best airing: {telemetry.safestWindowLabel}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {trendSlots.map(({ point, isSafe, isPeak }) => {
            const cat = getAQICategory(point.aqi);
            return (
              <div
                key={point.time}
                className={`p-3 rounded-2xl border text-center space-y-1 ${
                  isSafe
                    ? "bg-teal-950/60 border-teal-400"
                    : isPeak
                    ? "bg-rose-950/60 border-rose-500/40"
                    : "bg-elevated border-zinc-800"
                }`}
              >
                <p className="text-xs font-mono text-zinc-300">{point.time}</p>
                <p className={`font-display text-2xl font-bold ${cat.textColor}`}>{point.aqi}</p>
                <p className="text-[11px] font-mono text-zinc-300">PM2.5 {point.pm25}</p>
                {isSafe && (
                  <p className="text-[10px] font-bold text-teal-200 flex items-center justify-center gap-1">
                    <Sparkles size={10} aria-hidden="true" /> Safe Air Out
                  </p>
                )}
                {isPeak && <p className="text-[10px] font-bold text-rose-200">Peak Smog</p>}
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
