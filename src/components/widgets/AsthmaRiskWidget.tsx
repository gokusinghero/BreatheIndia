import React from "react";
import { Stethoscope } from "lucide-react";
import { UI_WIDGET_CONTAINER } from "../../constants/uiClasses";

const EMERGENCY_ASTHMA_AQI = 300;

/** Props accepted by `AsthmaRiskWidget`. */
export interface AsthmaRiskWidgetProps {
  /** Active ambient or simulated US AQI reading. */
  readonly aqi: number;
  /** Active monitoring city display name. */
  readonly cityName: string;
}

/**
 * Clinical action guide for asthma, COPD, and senior respiratory risk indexed to ambient AQI.
 *
 * @param props - Active US AQI value and city name.
 * @returns Asthma precaution protocol widget element.
 */
export const AsthmaRiskWidget = React.memo(function AsthmaRiskWidget({
  aqi,
  cityName
}: AsthmaRiskWidgetProps): React.ReactElement {
  const isEmergency = aqi >= EMERGENCY_ASTHMA_AQI;

  return (
    <div className={`${UI_WIDGET_CONTAINER} space-y-2.5 text-xs`}>
      <p className="font-bold text-teal-200 flex items-center gap-1.5">
        <Stethoscope size={14} aria-hidden="true" />
        <span>Respiratory &amp; Bronchial Precaution Protocol ({cityName} • {aqi} AQI)</span>
      </p>
      <ul className="space-y-1.5 text-zinc-200 list-disc pl-4">
        <li>
          <span className="font-semibold text-white">Green/Yellow Zone (PEFR &ge; 80%):</span> Keep maintenance inhaler accessible; avoid outdoor mornings below 9:30 AM.
        </li>
        <li>
          <span className="font-semibold text-amber-200">GRAP Stage III–IV Trigger:</span> Switch to fitted N95 on all outdoor steps; use warm saline gargle after evening transit.
        </li>
        <li className={isEmergency ? "text-rose-200 font-semibold" : "text-zinc-300"}>
          Severe Emergency Alert ({aqi} AQI): Keep HEPA purifier on High in bedrooms and contact pulmonologist if PEFR drops &ge;20%.
        </li>
      </ul>
    </div>
  );
});
