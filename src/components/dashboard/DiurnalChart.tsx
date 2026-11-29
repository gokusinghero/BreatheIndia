import React, { useMemo } from "react";
import { Clock } from "lucide-react";
import { classifyTrendSlots, getAQICategory } from "../../constants/aqiBands";
import { WHO_THRESHOLDS } from "../../constants/scientific";
import type { AirData, HourlyTrendPoint } from "../../types/telemetry";
import { SectionCard } from "../common/SectionCard";

/** Props accepted by `DiurnalChart`. */
export interface DiurnalChartProps {
  /** Active ambient or simulated air quality telemetry with 24-hour trend slots. */
  readonly effectiveAirData: AirData;
  /** Diurnal slot with the lowest ambient AQI. */
  readonly safestPoint: HourlyTrendPoint;
  /** Diurnal slot with the highest ambient AQI. */
  readonly peakPoint: HourlyTrendPoint;
  /** Formatted safest ventilation window label. */
  readonly safestWindowLabel: string;
}

const MIN_BAR_PCT = 14;

/**
 * 24-hour boundary-layer dispersion bar chart highlighting safest ventilation and peak smog hours.
 *
 * @param props - Telemetry trend series, diurnal extremes, and safest window label.
 * @returns Section card containing the 6-slot diurnal bar chart.
 */
export const DiurnalChart = React.memo(function DiurnalChart({
  effectiveAirData,
  safestPoint,
  peakPoint,
  safestWindowLabel
}: DiurnalChartProps): React.ReactElement {
  const slots = useMemo(
    () => classifyTrendSlots(effectiveAirData.trend, safestPoint, peakPoint),
    [effectiveAirData.trend, safestPoint, peakPoint]
  );

  return (
    <SectionCard ariaLabelledBy="diurnal-chart-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="diurnal-chart-heading" className="font-display font-bold text-zinc-100 flex items-center gap-2">
          <Clock size={17} className="text-teal-300" aria-hidden="true" />
          <span>24-Hour Smog Dispersion &amp; Ventilation Curve</span>
        </h2>
        <span className="text-xs font-mono text-teal-200">Safest Airing Window: {safestWindowLabel}</span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 items-end pt-4">
        {slots.map(({ point, isSafe, isPeak }) => {
          const cat = getAQICategory(point.aqi);
          const heightPct = Math.min(100, Math.max(MIN_BAR_PCT, Math.round((point.aqi / WHO_THRESHOLDS.CHART_MAX_AQI) * 100)));

          return (
            <div key={point.time} className="flex flex-col items-center gap-2">
              <div className="h-28 w-full flex items-end justify-center px-2">
                <div
                  className={`w-full max-w-[38px] rounded-t-xl transition-all ${cat.barColor} ${
                    isSafe ? "ring-2 ring-teal-300" : isPeak ? "ring-2 ring-amber-400" : "opacity-85"
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <div className="text-center">
                <p className="font-mono text-xs font-bold text-zinc-100">{point.aqi}</p>
                <p className="text-[11px] font-mono text-zinc-300">{point.time}</p>
                {isSafe && (
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-700 text-white">
                    Best Air
                  </span>
                )}
                {isPeak && (
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-950/80 border border-rose-500/40 text-rose-200">
                    Peak
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
});
