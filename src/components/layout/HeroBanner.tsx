import React from "react";
import { MapPin, Search } from "lucide-react";
import { UI_PILL_ACTIVE } from "../../constants/uiClasses";
import { POPULAR_CITIES } from "../../data/cities";
import type { City } from "../../types/telemetry";

/** Props accepted by `HeroBanner`. */
export interface HeroBannerProps {
  /** Currently selected monitoring city station. */
  readonly city: City;
  /** Callback triggered when a quick city chip is selected. */
  readonly onSelectCity: (city: City) => void;
  /** Callback opening the full city search dialog. */
  readonly onOpenSearch: () => void;
}

const FEATURED_CITIES = POPULAR_CITIES.slice(0, 6);

/**
 * Top application banner featuring primary `h1` heading and quick Indian city station chips.
 *
 * @param props - Current city, quick-select callback, and search modal trigger.
 * @returns Header landmark banner element.
 */
export const HeroBanner = React.memo(function HeroBanner({
  city,
  onSelectCity,
  onOpenSearch
}: HeroBannerProps): React.ReactElement {
  return (
    <header className="p-5 md:p-6 rounded-3xl bg-gradient-to-br from-surface via-[#0F1715] to-[#0A0F0E] border border-zinc-800 shadow-lg">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-teal-950/70 border border-teal-500/40 text-[11px] font-mono text-teal-200">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-300" aria-hidden="true" />
            <span>GRAP Winter Smog Defense • Household &amp; RWA Co-Pilot</span>
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
            BreatheSafe India
          </h1>
          <p className="text-xs md:text-sm text-zinc-300">
            Real-time exposure science, Berkeley Earth cigarette equivalence, frugal DIY indoor protection, and Society circular automation for Indian homes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FEATURED_CITIES.map((c) => {
            const active = c.name === city.name;
            return (
              <button
                key={c.name}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCity(c)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? `${UI_PILL_ACTIVE} shadow-[0_0_12px_rgba(15,118,110,0.4)]`
                    : "bg-elevated hover:bg-[#1F2C28] border-zinc-700 text-zinc-200"
                }`}
              >
                <MapPin size={11} aria-hidden="true" />
                <span>{c.name}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-haspopup="dialog"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-elevated hover:bg-[#1F2C28] border border-zinc-700 text-teal-200 cursor-pointer"
          >
            <Search size={12} aria-hidden="true" />
            <span>Search Any City</span>
          </button>
        </div>
      </div>
    </header>
  );
});
