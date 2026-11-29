import React from "react";
import { Footprints, Shield, ShieldCheck, Wind } from "lucide-react";
import { WHO_BAR_SCALES, WHO_THRESHOLDS } from "../../constants/scientific";
import type { AQIBand, AirData } from "../../types/telemetry";
import { SectionCard } from "../common/SectionCard";

/** Props accepted by `ProtocolAndPollutantsGrid`. */
export interface ProtocolAndPollutantsGridProps {
  /** Resolved US AQI band containing protocol verdicts and bar colors. */
  readonly aqiCategory: AQIBand;
  /** Active ambient or simulated air quality pollutant readings. */
  readonly effectiveAirData: AirData;
}

type PollutantKey = "pm25" | "pm10" | "no2" | "so2" | "o3" | "co";

interface PollutantBarSpec {
  readonly key: PollutantKey;
  readonly label: string;
  readonly limit: number;
  readonly scale: number;
}

const WHO_BAR_LIST: readonly PollutantBarSpec[] = Object.freeze([
  { key: "pm25", label: "PM2.5 Fine", limit: WHO_THRESHOLDS.PM25_24H_UG, scale: WHO_BAR_SCALES.PM25 },
  { key: "pm10", label: "PM10 Coarse", limit: WHO_THRESHOLDS.PM10_24H_UG, scale: WHO_BAR_SCALES.PM10 },
  { key: "no2", label: "NO₂ Traffic", limit: WHO_THRESHOLDS.NO2_24H_UG, scale: WHO_BAR_SCALES.NO2 },
  { key: "so2", label: "SO₂ Industrial", limit: WHO_THRESHOLDS.SO2_24H_UG, scale: WHO_BAR_SCALES.SO2 },
  { key: "o3", label: "O₃ Ozone", limit: WHO_THRESHOLDS.O3_24H_UG, scale: WHO_BAR_SCALES.O3 },
  { key: "co", label: "CO Monoxide", limit: WHO_THRESHOLDS.CO_24H_UG, scale: WHO_BAR_SCALES.CO }
]);

/**
 * Displays actionable GRAP protocol verdicts and all 6 live pollutant ratios vs WHO 24-hour guidelines.
 *
 * @param props - Active AQI category verdicts and pollutant concentration data.
 * @returns Two-column grid with protocol verdicts and WHO pollutant progress bars.
 */
export const ProtocolAndPollutantsGrid = React.memo(function ProtocolAndPollutantsGrid({
  aqiCategory,
  effectiveAirData
}: ProtocolAndPollutantsGridProps): React.ReactElement {
  const protocols = [
    { icon: Shield, title: "Outdoor Mask Standard", value: aqiCategory.mask },
    { icon: Footprints, title: "Outdoor Exercise Verdict", value: aqiCategory.exercise },
    { icon: Wind, title: "Window Ventilation Rule", value: aqiCategory.windows }
  ];

  const quickVerdicts = [
    { title: "Outdoor Walk", verdict: aqiCategory.walkVerdict },
    { title: "School Assembly", verdict: aqiCategory.schoolVerdict },
    { title: "Home Windows", verdict: aqiCategory.windowsVerdict }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <SectionCard ariaLabelledBy="protocol-verdicts-heading" className="space-y-4">
        <h2 id="protocol-verdicts-heading" className="font-display font-bold text-zinc-100 flex items-center gap-2">
          <ShieldCheck size={17} className="text-teal-300" aria-hidden="true" />
          <span>Active Protocol Verdicts</span>
        </h2>

        <div className="grid grid-cols-3 gap-2">
          {quickVerdicts.map((v) => (
            <div key={v.title} className={`p-2.5 rounded-xl border text-center ${aqiCategory.verdictPillClass}`}>
              <p className="text-[11px] opacity-85">{v.title}</p>
              <p className="text-xs font-bold mt-0.5">{v.verdict}</p>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          {protocols.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="p-3 rounded-xl bg-elevated border border-zinc-800 flex items-start gap-2.5">
                <Icon size={15} className="text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-zinc-100">{p.title}</p>
                  <p className="text-xs text-zinc-300 mt-0.5">{p.value}</p>
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard ariaLabelledBy="pollutant-breakdown-heading" className="space-y-4">
        <h2 id="pollutant-breakdown-heading" className="font-display font-bold text-zinc-100">
          Pollutant Breakdown vs WHO Limit
        </h2>
        <div className="space-y-3">
          {WHO_BAR_LIST.map((spec) => {
            const rawVal = effectiveAirData[spec.key];
            const pct = Math.min(100, Math.round((rawVal / spec.limit) * spec.scale));
            return (
              <div key={spec.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-200">{spec.label}</span>
                  <span className="font-mono text-teal-200">
                    {rawVal} µg/m³ <span className="text-zinc-300">(WHO 24h: {spec.limit})</span>
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${spec.label} vs WHO 24-hour guideline`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  className="h-2 rounded-full bg-canvas overflow-hidden border border-zinc-800"
                >
                  <div className={`h-full rounded-full ${aqiCategory.barColor}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
});
