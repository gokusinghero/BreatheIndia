import React, { memo, useMemo } from "react";
import { Activity, Flame, Sparkles, Sun, Wind } from "lucide-react";

const WHO_PM25_24H_UG = 15;
const WHO_PM10_24H_UG = 45;
const SEVERE_WALK_AQI_THRESHOLD = 200;

/**
 * Renders an individual pollutant metric tile in the multi-pollutant telemetry grid.
 */
function PollutantTile({ label, value, icon: Icon, iconClass, subtext, subClass }) {
  return (
    <div className="p-4 rounded-2xl bg-[#161B19] border border-zinc-800 hover:border-emerald-500/60 transition-all">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-zinc-300">{label}</span>
        <Icon size={14} className={iconClass} aria-hidden="true" />
      </div>
      <span className="font-mono font-bold text-2xl md:text-3xl text-zinc-100 block my-1">
        {value}
      </span>
      <span className={`text-xs ${subClass}`}>{subtext}</span>
    </div>
  );
}

/**
 * 10-Second Tailored Protocol Verdicts and Multi-Pollutant Telemetry Bento grid.
 */
function ProtocolAndPollutantsGrid({
  effectiveAirData,
  aqiCategory,
  lifestyle,
  metrics,
  safestWindowLabel
}) {
  const verdictCards = useMemo(
    () => [
      {
        step: "01 / MORNING WALK",
        badge: aqiCategory.walkVerdict,
        badgeClass: aqiCategory.verdictPillClass,
        title: aqiCategory.walk,
        note:
          lifestyle.hasAsthma || lifestyle.hasSeniors
            ? "Priority alert for seniors/asthma: exercise strictly indoors until afternoon sun."
            : effectiveAirData.aqi > SEVERE_WALK_AQI_THRESHOLD
            ? "Shift cardio indoors. Deep inhalation of PM2.5 bypasses nasal cilia."
            : "Safe for regular outdoor jogging and morning strolls."
      },
      {
        step: `02 / ${lifestyle.hasKids ? "KIDS & COMMUTE" : "TRANSIT SHIELD"}`,
        badge: aqiCategory.schoolVerdict,
        badgeClass: aqiCategory.verdictPillClass,
        title: aqiCategory.mask,
        note: `${metrics.commuteObj.note}. ${
          lifestyle.hasKids ? "Fasten child N95 before school bus queue." : "Keep nose-clip sealed."
        }`
      },
      {
        step: "03 / VENTILATION",
        badge: aqiCategory.windowsVerdict,
        badgeClass: aqiCategory.verdictPillClass,
        title: aqiCategory.windows,
        note: (
          <>
            Safest flush window today:{" "}
            <strong className="text-emerald-300">{safestWindowLabel}</strong>.
          </>
        )
      },
      {
        step: "04 / INDOOR SHIELD",
        badge: `~${metrics.protectedIndoorAQI} AQI`,
        badgeClass: "bg-emerald-950/50 text-emerald-200 border-zinc-800",
        title: `Purifier: ${aqiCategory.purifierSpeed}`,
        note: (
          <>
            Your active indoor hacks cut indoor smog by{" "}
            <strong className="text-emerald-300">
              {Math.max(0, metrics.unshieldedIndoorAQI - metrics.protectedIndoorAQI)} AQI
            </strong>
            .
          </>
        )
      }
    ],
    [
      aqiCategory,
      lifestyle.hasAsthma,
      lifestyle.hasSeniors,
      lifestyle.hasKids,
      effectiveAirData.aqi,
      metrics.commuteObj.note,
      metrics.protectedIndoorAQI,
      metrics.unshieldedIndoorAQI,
      safestWindowLabel
    ]
  );

  const pollutants = useMemo(
    () => [
      {
        label: "PM2.5 (Fine Smog)",
        value: effectiveAirData.pm25,
        icon: Flame,
        iconClass: "text-emerald-300",
        subtext:
          effectiveAirData.pm25 > WHO_PM25_24H_UG
            ? `${Math.round(effectiveAirData.pm25 / WHO_PM25_24H_UG)}x WHO Limit`
            : "Within safe range",
        subClass: "text-red-300 font-semibold"
      },
      {
        label: "PM10 (Coarse Dust)",
        value: effectiveAirData.pm10,
        icon: Wind,
        iconClass: "text-amber-300",
        subtext:
          effectiveAirData.pm10 > WHO_PM10_24H_UG
            ? `${Math.round(effectiveAirData.pm10 / WHO_PM10_24H_UG)}x WHO Limit`
            : "Within safe range",
        subClass: "text-amber-300 font-semibold"
      },
      {
        label: "NO₂ (Vehicle Exhaust)",
        value: effectiveAirData.no2,
        icon: Activity,
        iconClass: "text-teal-300",
        subtext: "Urban Traffic Inflow",
        subClass: "text-zinc-300"
      },
      {
        label: "Ozone (O₃)",
        value: effectiveAirData.o3,
        icon: Sun,
        iconClass: "text-cyan-300",
        subtext: "Sunlight Photochemical",
        subClass: "text-zinc-300"
      }
    ],
    [effectiveAirData.pm25, effectiveAirData.pm10, effectiveAirData.no2, effectiveAirData.o3]
  );

  return (
    <>
      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <Sparkles size={13} className="text-emerald-300" aria-hidden="true" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200 font-mono">
              10-Second Tailored Protocol Verdicts
            </h2>
          </div>
          <span className="text-xs text-zinc-300 font-mono">Calibrated to Your Profile</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {verdictCards.map((card) => (
            <div
              key={card.step}
              className="p-4 rounded-2xl bg-[#161B19] border border-zinc-800 hover:border-emerald-500/60 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3 gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">
                    {card.step}
                  </span>
                  <span className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${card.badgeClass}`}>
                    {card.badge}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-zinc-100 leading-snug">{card.title}</h3>
              </div>
              <p className="text-xs text-zinc-300 mt-3 pt-3 border-t border-zinc-800">
                {card.note}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3 px-1">
          <div className="flex items-center gap-2">
            <Sparkles size={13} className="text-emerald-300" aria-hidden="true" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200 font-mono">
              Multi-Pollutant Telemetry Bento (µg/m³)
            </h2>
          </div>
          <span className="text-xs text-zinc-300 font-mono">WHO Standard Calibrated</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {pollutants.map((p) => (
            <PollutantTile key={p.label} {...p} />
          ))}
        </div>
      </div>
    </>
  );
}

export default memo(ProtocolAndPollutantsGrid);
