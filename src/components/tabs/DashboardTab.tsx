import type React from "react";
import { useCallback } from "react";
import { usePreferences, useTelemetry, useUi } from "../../context/BreatheSafeContext";
import { TelemetryHeroCard } from "../dashboard/TelemetryHeroCard";
import { HouseholdProfilerCard } from "../dashboard/HouseholdProfilerCard";
import { ProtocolAndPollutantsGrid } from "../dashboard/ProtocolAndPollutantsGrid";
import { DiurnalChart } from "../dashboard/DiurnalChart";

/**
 * Primary Dashboard view composing live AQI telemetry, household profiler,
 * GRAP advisory verdicts, WHO pollutant ratios, and 24-hour dispersion chart.
 *
 * @returns Dashboard tab panel element.
 */
export default function DashboardTab(): React.ReactElement {
  const telemetry = useTelemetry();
  const prefs = usePreferences();
  const ui = useUi();

  const { setIsSimulatingAQI } = telemetry;
  const { setIsSearchOpen } = ui;

  const handleToggleSim = useCallback(
    () => setIsSimulatingAQI((prev) => !prev),
    [setIsSimulatingAQI]
  );
  const handleOpenSearch = useCallback(() => setIsSearchOpen(true), [setIsSearchOpen]);

  return (
    <div id="panel-dashboard" role="tabpanel" aria-labelledby="tab-dashboard" className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <TelemetryHeroCard
            city={telemetry.city}
            loading={telemetry.loading}
            errorMsg={telemetry.errorMsg}
            effectiveAirData={telemetry.effectiveAirData}
            aqiCategory={telemetry.aqiCategory}
            locationProfile={telemetry.locationProfile}
            metrics={prefs.metrics}
            isSimulatingAQI={telemetry.isSimulatingAQI}
            onToggleSimulating={handleToggleSim}
            simulatedAQI={telemetry.simulatedAQI}
            onChangeSimulatedAQI={telemetry.setSimulatedAQI}
            onRefresh={telemetry.handleRefreshTelemetry}
            onOpenSearch={handleOpenSearch}
            onAskAi={ui.askAiWithTopic}
          />
        </div>

        <HouseholdProfilerCard
          lifestyle={prefs.lifestyle}
          setLifestyle={prefs.setLifestyle}
          metrics={prefs.metrics}
        />
      </div>

      <ProtocolAndPollutantsGrid
        aqiCategory={telemetry.aqiCategory}
        effectiveAirData={telemetry.effectiveAirData}
      />

      <DiurnalChart
        effectiveAirData={telemetry.effectiveAirData}
        safestPoint={telemetry.safestPoint}
        peakPoint={telemetry.peakPoint}
        safestWindowLabel={telemetry.safestWindowLabel}
      />
    </div>
  );
}
