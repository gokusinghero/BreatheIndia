import React, { useState } from "react";
import { Clock } from "lucide-react";
import { WHO_THRESHOLDS } from "../../constants/scientific";
import { UI_WIDGET_CONTAINER } from "../../constants/uiClasses";
import type { HourlyTrendPoint } from "../../types/telemetry";

const DEFAULT_SLOT_INDEX = 3;
const BOUNDARY_HIGH_M = 950;
const BOUNDARY_LOW_M = 240;
const SAFE_AIR_AQI_CUTOFF = 180;
const FALLBACK_POINT: HourlyTrendPoint = { time: "3 PM", aqi: 140, pm25: 75 };

/** Props accepted by `DiurnalInversionWidget`. */
export interface DiurnalInversionWidgetProps {
  /** Ordered diurnal hourly AQI/PM2.5 trend points. */
  readonly trend: readonly HourlyTrendPoint[];
}

/**
 * Interactive 24-hour boundary-layer scrubber showing thermal inversion height vs AQI dispersion.
 *
 * @param props - Diurnal hourly trend array.
 * @returns Interactive diurnal boundary-layer scrubber widget element.
 */
export const DiurnalInversionWidget = React.memo(function DiurnalInversionWidget({
  trend
}: DiurnalInversionWidgetProps): React.ReactElement {
  const maxIndex = Math.max(0, Math.min(WHO_THRESHOLDS.DIURNAL_SLIDER_MAX_INDEX, trend.length - 1));
  const [slotIdx, setSlotIdx] = useState(Math.min(DEFAULT_SLOT_INDEX, maxIndex));
  const safeIdx = Math.min(slotIdx, maxIndex);
  const point = trend[safeIdx] ?? trend[0] ?? FALLBACK_POINT;
  const isSolarWindow = point.aqi <= SAFE_AIR_AQI_CUTOFF;
  const mixingHeightM = isSolarWindow ? BOUNDARY_HIGH_M : BOUNDARY_LOW_M;

  return (
    <div className={`${UI_WIDGET_CONTAINER} space-y-3`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-teal-200 flex items-center gap-1.5">
          <Clock size={14} aria-hidden="true" />
          <span>24-Hour Boundary Layer &amp; Mixing Height Scrubber</span>
        </p>
        <span className="text-[11px] font-mono text-zinc-200">{point.time}</span>
      </div>

      <div className="space-y-1">
        <label htmlFor="inversion-scrubber-slider" className="sr-only">
          Scrub time of day
        </label>
        <input
          id="inversion-scrubber-slider"
          type="range"
          min={0}
          max={maxIndex}
          value={safeIdx}
          aria-valuetext={`${point.time}: ${point.aqi} AQI`}
          onChange={(e) => setSlotIdx(Number(e.target.value))}
          className="w-full accent-teal-400 cursor-pointer"
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="p-2 rounded-xl bg-surface border border-zinc-800">
          <p className="text-zinc-300">Hourly AQI</p>
          <p className="font-mono font-bold text-zinc-100">{point.aqi}</p>
        </div>
        <div className="p-2 rounded-xl bg-surface border border-zinc-800">
          <p className="text-zinc-300">Mixing Lid</p>
          <p className="font-mono font-bold text-teal-300">~{mixingHeightM} m</p>
        </div>
        <div className="p-2 rounded-xl bg-surface border border-zinc-800">
          <p className="text-zinc-300">Window Rule</p>
          <p className={`font-bold ${isSolarWindow ? "text-teal-300" : "text-amber-300"}`}>
            {isSolarWindow ? "Vent 15–20m" : "Keep Sealed"}
          </p>
        </div>
      </div>
    </div>
  );
});
