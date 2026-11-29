import React from "react";
import { MapPin, Navigation, Search, Wind } from "lucide-react";
import type { City, TabId } from "../../types/telemetry";
import { TabButtonList } from "./TabButtonList";

/** Props accepted by `MobileNavbar`. */
export interface MobileNavbarProps {
  /** Currently active application section tab identifier. */
  readonly activeTab: TabId;
  /** Callback switching the active application section tab. */
  readonly setActiveTab: (tab: TabId) => void;
  /** Keyboard navigation handler for WAI-ARIA tablist arrow/Home/End keys. */
  readonly handleTabKeyDown: (e: React.KeyboardEvent, id: TabId, prefix: string) => void;
  /** Currently selected monitoring city station. */
  readonly city: City;
  /** Callback opening the city search modal dialog. */
  readonly onOpenSearch: () => void;
  /** Callback triggering browser geolocation detection. */
  readonly onDetectGPS: () => void;
  /** Whether telemetry sync or GPS detection is currently in flight. */
  readonly loading: boolean;
}

/**
 * Sticky mobile header bar with quick GPS/city triggers and horizontal section tabs.
 *
 * @param props - Active tab state, keyboard handler, city metadata, and action callbacks.
 * @returns Mobile-only sticky navigation bar element.
 */
export const MobileNavbar = React.memo(function MobileNavbar({
  activeTab,
  setActiveTab,
  handleTabKeyDown,
  city,
  onOpenSearch,
  onDetectGPS,
  loading
}: MobileNavbarProps): React.ReactElement {
  return (
    <div className="lg:hidden sticky top-0 z-40 bg-canvas/95 backdrop-blur-xl border-b border-zinc-800">
      <div
        role="region"
        aria-label="Station controls"
        className="px-4 pt-3 pb-2 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-700 flex items-center justify-center shadow-[0_0_14px_rgba(15,118,110,0.4)]">
            <Wind size={18} className="text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display font-bold text-base tracking-tight text-white">
              BreatheSafe <span className="text-teal-300">India</span>
            </p>
            <p className="text-[11px] font-mono text-zinc-300 flex items-center gap-1">
              <MapPin size={10} className="text-teal-300" aria-hidden="true" /> {city.name}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onDetectGPS}
            disabled={loading}
            aria-label="Detect my GPS location"
            className="p-2 rounded-xl bg-surface border border-zinc-800 text-zinc-200 hover:text-white cursor-pointer disabled:opacity-50"
          >
            <Navigation size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            aria-haspopup="dialog"
            aria-label={`Select city, currently ${city.name}`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-zinc-800 text-xs font-semibold text-zinc-100 hover:border-teal-500/60 cursor-pointer"
          >
            <Search size={13} className="text-teal-300" aria-hidden="true" />
            <span>City</span>
          </button>
        </div>
      </div>
      <nav aria-label="Mobile navigation" className="px-4 pb-3">
        <div
          role="tablist"
          aria-label="Mobile application sections"
          aria-orientation="horizontal"
          className="grid grid-cols-6 gap-1"
        >
          <TabButtonList
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            handleTabKeyDown={handleTabKeyDown}
            idPrefix="mobile-tab"
            mobile
          />
        </div>
      </nav>
    </div>
  );
});
