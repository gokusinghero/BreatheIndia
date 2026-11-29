import React from "react";
import { Wrench } from "lucide-react";
import { PURIFIER_BENCHMARK, compute3YrTco, computeDiy3YrSavings } from "../../constants/scientific";
import { UI_WIDGET_CONTAINER } from "../../constants/uiClasses";

const DIY_SAVINGS_3YR = computeDiy3YrSavings();

const BENCH_ROWS = Object.freeze([
  {
    name: "DIY Exhaust Fan + HEPA H13",
    initial: PURIFIER_BENCHMARK.DIY_INITIAL_RS,
    annualFilter: PURIFIER_BENCHMARK.DIY_ANNUAL_FILTER_RS,
    watts: PURIFIER_BENCHMARK.DIY_WATTS,
    cadr: PURIFIER_BENCHMARK.DIY_CADR
  },
  {
    name: "Mid-Range Branded Unit",
    initial: PURIFIER_BENCHMARK.MID_INITIAL_RS,
    annualFilter: PURIFIER_BENCHMARK.MID_ANNUAL_FILTER_RS,
    watts: PURIFIER_BENCHMARK.MID_WATTS,
    cadr: PURIFIER_BENCHMARK.MID_CADR
  },
  {
    name: "Flagship Smart Purifier",
    initial: PURIFIER_BENCHMARK.PRO_INITIAL_RS,
    annualFilter: PURIFIER_BENCHMARK.PRO_ANNUAL_FILTER_RS,
    watts: PURIFIER_BENCHMARK.PRO_WATTS,
    cadr: PURIFIER_BENCHMARK.PRO_CADR
  }
]);

/** Props accepted by `PurifierBenchWidget`. */
export interface PurifierBenchWidgetProps {
  /** Bedroom area in square feet displayed in the widget header. */
  readonly roomSqFt: number;
}

/**
 * Interactive 3-year Total Cost of Ownership benchmark comparing frugal DIY HEPA builds with retail purifiers.
 *
 * @param props - Bedroom square footage for context.
 * @returns 3-year purifier Total Cost of Ownership benchmark widget element.
 */
export const PurifierBenchWidget = React.memo(function PurifierBenchWidget({
  roomSqFt
}: PurifierBenchWidgetProps): React.ReactElement {
  return (
    <div className={`${UI_WIDGET_CONTAINER} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-teal-200 flex items-center gap-1.5">
          <Wrench size={14} aria-hidden="true" />
          <span>3-Year Total Cost of Ownership ({roomSqFt} sq ft bedroom)</span>
        </p>
        <span className="text-[11px] font-mono text-teal-300">
          DIY saves ₹{DIY_SAVINGS_3YR.toLocaleString("en-IN")} vs Mid-Range
        </span>
      </div>

      <div className="space-y-2">
        {BENCH_ROWS.map((row) => {
          const total3Yr = compute3YrTco(row);
          return (
            <div key={row.name} className="p-2.5 rounded-xl bg-surface border border-zinc-800 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-zinc-100">{row.name}</p>
                <p className="text-[11px] font-mono text-zinc-300">
                  CADR {row.cadr} m³/hr • {row.watts}W
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono font-bold text-teal-300">₹{total3Yr.toLocaleString("en-IN")}</p>
                <p className="text-[10px] font-mono text-zinc-300">{PURIFIER_BENCHMARK.TCO_YEARS}-Yr TCO</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
