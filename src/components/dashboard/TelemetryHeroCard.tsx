import React from "react";
import { AlertTriangle, Bot, Info, ShieldAlert } from "lucide-react";
import { UI_ELEVATED_CARD, UI_PRIMARY_BUTTON } from "../../constants/uiClasses";
import type { PersonalMetrics } from "../../types/household";
import type { AQIBand, AirData, City, LocationProfile } from "../../types/telemetry";
import { SectionCard } from "../common/SectionCard";
import { SmogSimulatorBar } from "./SmogSimulatorBar";
import { StationHeaderBar } from "./StationHeaderBar";

/** Props accepted by `TelemetryHeroCard`. */
export interface TelemetryHeroCardProps {
  /** Currently active monitoring city station. */
  readonly city: City;
  /** Whether live telemetry or GPS detection is loading. */
  readonly loading: boolean;
  /** Optional non-fatal telemetry fallback notice. */
  readonly errorMsg: string | null;
  /** Active ambient or simulated air quality snapshot. */
  readonly effectiveAirData: AirData;
  /** Resolved US AQI category and GRAP protocol stage. */
  readonly aqiCategory: AQIBand;
  /** Localized city smog drivers and mitigation tip. */
  readonly locationProfile: LocationProfile;
  /** Computed household exposure and cigarette-equivalence metrics. */
  readonly metrics: PersonalMetrics;
  /** Whether the interactive AQI simulator is active. */
  readonly isSimulatingAQI: boolean;
  /** Callback toggling the AQI simulator bar. */
  readonly onToggleSimulating: () => void;
  /** Simulated AQI slider value when simulator mode is enabled. */
  readonly simulatedAQI: number;
  /** Callback updating the simulated AQI value. */
  readonly onChangeSimulatedAQI: (aqi: number) => void;
  /** Callback triggering a fresh uncached live telemetry fetch. */
  readonly onRefresh: () => void;
  /** Callback opening the city search modal dialog. */
  readonly onOpenSearch: () => void;
  /** Callback launching AI Co-Pilot pre-filled with a localized prompt. */
  readonly onAskAi: (topic: string) => void;
}

/**
 * Primary telemetry hero card presenting live/simulated AQI, GRAP protocol stage,
 * cigarette equivalence, and protected indoor projection.
 *
 * @param props - Telemetry data, AQI band, household metrics, and station actions.
 * @returns Telemetry hero section card element.
 */
export const TelemetryHeroCard = React.memo(function TelemetryHeroCard({
  city,
  loading,
  errorMsg,
  effectiveAirData,
  aqiCategory,
  locationProfile,
  metrics,
  isSimulatingAQI,
  onToggleSimulating,
  simulatedAQI,
  onChangeSimulatedAQI,
  onRefresh,
  onOpenSearch,
  onAskAi
}: TelemetryHeroCardProps): React.ReactElement {
  return (
    <SectionCard ariaLabelledBy="telemetry-hero-heading" className="relative overflow-hidden shadow-2xl space-y-5">
      <h2 id="telemetry-hero-heading" className="sr-only">Live Air Quality Telemetry &amp; Station Controls</h2>
      <StationHeaderBar
        cityName={city.name}
        updatedAt={effectiveAirData.updatedAt}
        loading={loading}
        isSimulatingAQI={isSimulatingAQI}
        onToggleSimulating={onToggleSimulating}
        onRefresh={onRefresh}
        onOpenSearch={onOpenSearch}
      />

      {isSimulatingAQI && <SmogSimulatorBar simulatedAQI={simulatedAQI} onChangeSimulatedAQI={onChangeSimulatedAQI} />}

      {errorMsg && (
        <div role="status" className="p-2.5 rounded-xl bg-amber-950/60 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2">
          <Info size={14} aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-300">Current Ambient Index</span>
          <div className="flex items-baseline gap-3 mt-1">
            <span className={`font-display text-6xl md:text-7xl font-bold tracking-tighter ${aqiCategory.textColor}`}>
              {effectiveAirData.aqi}
            </span>
            <span className="text-sm font-mono text-zinc-300">US AQI</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${aqiCategory.badgeClass}`}>
              {aqiCategory.status}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-mono bg-elevated text-zinc-200 border border-zinc-700">
              {aqiCategory.grap}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-canvas/85 border border-zinc-800 space-y-1.5 min-w-[215px]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">Unshielded Outdoor Eq:</span>
            <span className="font-mono font-bold text-rose-300 flex items-center gap-1">
              <AlertTriangle size={12} aria-hidden="true" /> {metrics.outdoorCigarettes} cig/day
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300">Your Protected Indoor:</span>
            <span className="font-mono font-bold text-teal-300">{metrics.protectedIndoorAQI} AQI</span>
          </div>
          <div className="flex items-center justify-between text-xs border-t border-zinc-800 pt-1.5">
            <span className="text-zinc-300">Dose Avoided:</span>
            <span className="font-mono font-bold text-teal-200">
              -{metrics.exposureDropPct}% ({metrics.familyPm25AvoidedMgDay} mg/day)
            </span>
          </div>
        </div>
      </div>

      <div className={`p-4 ${UI_ELEVATED_CARD} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div className="flex items-start gap-2.5 text-xs">
          <ShieldAlert size={16} className="text-teal-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold text-zinc-100">
              {city.name} Smog Drivers: <span className="font-normal text-zinc-300">{locationProfile.smogDrivers}</span>
            </p>
            <p className="text-teal-200">{locationProfile.localTip}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onAskAi(`Plan my low-emission daily routine today in ${city.name} at ${effectiveAirData.aqi} AQI`)}
          className={`px-3.5 py-2 whitespace-nowrap flex items-center gap-1.5 shadow-[0_0_15px_rgba(15,118,110,0.4)] ${UI_PRIMARY_BUTTON}`}
        >
          <Bot size={13} aria-hidden="true" />
          <span>Ask AI Co-Pilot</span>
        </button>
      </div>
    </SectionCard>
  );
});
