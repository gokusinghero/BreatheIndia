import type React from "react";
import { Home } from "lucide-react";
import { UI_TEAL_BADGE } from "../../constants/uiClasses";
import { usePreferences, useTelemetry, useUi } from "../../context/BreatheSafeContext";
import { INDOOR_HACKS_DATA } from "../../data/swapsAndHacks";
import { SectionCard } from "../common/SectionCard";
import { DiyPurifierCard } from "../indoor/DiyPurifierCard";

/**
 * Indoor Air Shield tab: before/after indoor AQI simulation, low-cost home hacks, and DIY HEPA guide.
 *
 * @returns Indoor air protection tab panel element.
 */
export default function IndoorTab(): React.ReactElement {
  const telemetry = useTelemetry();
  const prefs = usePreferences();
  const ui = useUi();

  return (
    <div id="panel-indoor" role="tabpanel" aria-labelledby="tab-indoor" className="space-y-6">
      <SectionCard ariaLabelledBy="indoor-shield-heading" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className={UI_TEAL_BADGE}>
              Indoor Air Quality Shield
            </span>
            <h2 id="indoor-shield-heading" className="font-display text-xl md:text-2xl font-bold text-white mt-2 flex items-center gap-2">
              <Home size={20} className="text-teal-300" aria-hidden="true" />
              <span>Frugal Home Protection Simulator</span>
            </h2>
            <p className="text-xs text-zinc-300 mt-1">
              In {telemetry.city.name} ({telemetry.effectiveAirData.aqi} outdoor AQI), sealing &amp; cleaning drops indoor levels from{" "}
              <span className="font-mono text-rose-200">{prefs.metrics.unshieldedIndoorAQI}</span> to{" "}
              <span className="font-mono text-teal-300 font-bold">{prefs.metrics.protectedIndoorAQI} AQI</span>.
            </p>
          </div>

          <div className="flex gap-3 text-center">
            <div className="px-4 py-2.5 rounded-2xl bg-rose-950/50 border border-rose-500/40">
              <p className="text-[11px] font-mono text-zinc-300">Unshielded</p>
              <p className="font-display text-2xl font-bold text-rose-200">{prefs.metrics.unshieldedIndoorAQI}</p>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-teal-950/60 border border-teal-500/40">
              <p className="text-[11px] font-mono text-zinc-300">Protected</p>
              <p className="font-display text-2xl font-bold text-teal-200">{prefs.metrics.protectedIndoorAQI}</p>
            </div>
          </div>
        </div>

        <fieldset className="border-0 p-0 m-0 space-y-3">
          <legend className="text-xs font-semibold text-zinc-200">Toggle active indoor protections</legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {INDOOR_HACKS_DATA.map((hack) => {
              const active = prefs.indoorActions[hack.key];
              const titleId = `hack-title-${hack.key}`;
              const inputId = `hack-check-${hack.key}`;

              return (
                <div
                  key={hack.key}
                  className={`p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                    active ? "bg-teal-950/35 border-teal-500/45" : "bg-elevated border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={active}
                    aria-labelledby={titleId}
                    onChange={(e) =>
                      prefs.setIndoorActions((prev) => ({ ...prev, [hack.key]: e.target.checked }))
                    }
                    className="mt-1 w-4 h-4 accent-teal-400 cursor-pointer shrink-0"
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor={inputId} id={titleId} className="font-display font-bold text-sm text-zinc-100 cursor-pointer">
                        {hack.title}
                      </label>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-teal-950/70 text-teal-200 border border-teal-500/40">
                        {hack.badge}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-200">{hack.desc}</p>
                    <p className="text-[11px] text-zinc-300">
                      {hack.why} • <span className="font-mono text-teal-200">Cost: {hack.cost}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>
      </SectionCard>

      <DiyPurifierCard
        roomSqFt={prefs.roomSqFt}
        setRoomSqFt={prefs.setRoomSqFt}
        roomAchStats={prefs.roomAchStats}
        onAskAi={ui.askAiWithTopic}
      />
    </div>
  );
}
