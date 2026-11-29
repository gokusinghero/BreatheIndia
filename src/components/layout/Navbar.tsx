import React from "react";
import { MapPin, Navigation, Search, Shield, Wind } from "lucide-react";
import { UI_SURFACE_CARD } from "../../constants/uiClasses";
import type { City, TabId } from "../../types/telemetry";
import { MobileNavbar } from "./MobileNavbar";
import { TabButtonList } from "./TabButtonList";

/** Props accepted by `Navbar`. */
export interface NavbarProps {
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
 * Responsive navigation chrome with separate mobile header region + tablist and desktop sidebar.
 *
 * @param props - Active tab state, keyboard handler, city metadata, and action callbacks.
 * @returns Mobile sticky navbar and desktop sidebar navigation elements.
 */
export const Navbar = React.memo(function Navbar({
  activeTab,
  setActiveTab,
  handleTabKeyDown,
  city,
  onOpenSearch,
  onDetectGPS,
  loading
}: NavbarProps): React.ReactElement {
  return (
    <>
      <MobileNavbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        handleTabKeyDown={handleTabKeyDown}
        city={city}
        onOpenSearch={onOpenSearch}
        onDetectGPS={onDetectGPS}
        loading={loading}
      />

      <aside
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] w-full p-4 ${UI_SURFACE_CARD} space-y-5`}
      >
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="w-10 h-10 rounded-2xl bg-teal-700 flex items-center justify-center shadow-[0_0_16px_rgba(15,118,110,0.4)] shrink-0">
            <Wind size={20} className="text-white" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display font-bold text-lg tracking-tight text-white">
              BreatheSafe <span className="text-teal-300">India</span>
            </p>
            <p className="text-[11px] font-mono text-zinc-300">GenAI Clean-Air Co-Pilot</p>
          </div>
        </div>

        <div className="flex-1">
          <p className="px-2 pb-1.5 text-[11px] font-mono uppercase tracking-wider text-zinc-300">Modules</p>
          <nav aria-label="Primary sections">
            <div
              role="tablist"
              aria-label="Application sections"
              aria-orientation="vertical"
              className="space-y-1.5"
            >
              <TabButtonList
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                handleTabKeyDown={handleTabKeyDown}
                idPrefix="tab"
              />
            </div>
          </nav>
        </div>

        <div className="pt-3 border-t border-zinc-800 space-y-2">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-haspopup="dialog"
            aria-label={`Select city, currently ${city.name}`}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-elevated hover:bg-[#1F2C28] border border-zinc-800 text-xs text-zinc-100 cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <MapPin size={14} className="text-teal-300 shrink-0" aria-hidden="true" />
              <span className="font-semibold truncate">{city.name}</span>
            </span>
            <Search size={13} className="text-zinc-300 shrink-0" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDetectGPS}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-elevated hover:bg-[#1F2C28] border border-zinc-800 text-xs font-semibold text-teal-200 cursor-pointer disabled:opacity-50"
          >
            <Navigation size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            <span>{loading ? "Syncing GPS..." : "Use My GPS Location"}</span>
          </button>
          <p className="flex items-center gap-1.5 px-2 text-[11px] text-zinc-300">
            <Shield size={12} className="text-teal-300 shrink-0" aria-hidden="true" />
            <span>Privacy-first • Session-only AI key</span>
          </p>
        </div>
      </aside>
    </>
  );
});
