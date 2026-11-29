import React from "react";
import { MapPin, RefreshCw, Sliders } from "lucide-react";
import { UI_PILL_ACTIVE } from "../../constants/uiClasses";

/** Props accepted by `StationHeaderBar`. */
export interface StationHeaderBarProps {
  /** Active monitoring station city name. */
  readonly cityName: string;
  /** Formatted timestamp or status label for the latest telemetry reading. */
  readonly updatedAt: string;
  /** Whether a live API refresh is currently running. */
  readonly loading: boolean;
  /** Whether simulated AQI stress-test mode is active. */
  readonly isSimulatingAQI: boolean;
  /** Callback toggling AQI simulator mode. */
  readonly onToggleSimulating: () => void;
  /** Callback triggering uncached live telemetry refresh. */
  readonly onRefresh: () => void;
  /** Callback opening the city search dialog. */
  readonly onOpenSearch: () => void;
}

/**
 * Top telemetry status bar with live/simulator indicator, sync action, and city switcher.
 *
 * @param props - Station metadata, loading/simulator flags, and action handlers.
 * @returns Header status bar element inside the telemetry card.
 */
export const StationHeaderBar = React.memo(function StationHeaderBar({
  cityName,
  updatedAt,
  loading,
  isSimulatingAQI,
  onToggleSimulating,
  onRefresh,
  onOpenSearch
}: StationHeaderBarProps): React.ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-xs font-mono text-zinc-300">
        <span
          className={`w-2 h-2 rounded-full ${isSimulatingAQI ? "bg-amber-400 animate-pulse" : "bg-teal-400"}`}
          aria-hidden="true"
        />
        <span>
          {isSimulatingAQI ? "SIMULATOR ACTIVE" : "LIVE STATION"} • {cityName} ({updatedAt})
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={isSimulatingAQI}
          onClick={onToggleSimulating}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
            isSimulatingAQI
              ? `${UI_PILL_ACTIVE} shadow-[0_0_12px_rgba(15,118,110,0.5)]`
              : "bg-elevated hover:bg-[#1F2C28] text-teal-200 border-zinc-700"
          }`}
        >
          <Sliders size={12} aria-hidden="true" />
          <span>{isSimulatingAQI ? "Exit Smog Simulator" : "Simulate Smog AQI"}</span>
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-elevated hover:bg-[#1F2C28] text-xs font-semibold text-zinc-200 border border-zinc-700 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          <span>Sync Live</span>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-haspopup="dialog"
          className="flex items-center gap-1 text-xs text-teal-200 hover:text-white underline underline-offset-4 cursor-pointer"
        >
          <MapPin size={12} aria-hidden="true" />
          <span>Change City</span>
        </button>
      </div>
    </div>
  );
});
