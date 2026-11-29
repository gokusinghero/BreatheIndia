import React from "react";
import {
  Bot,
  Clock,
  Home,
  LayoutDashboard,
  Leaf,
  Share2,
  type LucideIcon
} from "lucide-react";
import type { TabId } from "../../types/telemetry";

/** Metadata defining a primary navigation tab item. */
export interface NavTabSpec {
  /** Canonical tab identifier. */
  readonly id: TabId;
  /** Full desktop navigation label. */
  readonly label: string;
  /** Lucide icon component rendered beside the tab label. */
  readonly icon: LucideIcon;
  /** Compact mobile navigation label. */
  readonly short: string;
}

/** Ordered specification list for all application section tabs. */
export const NAV_TABS: readonly NavTabSpec[] = Object.freeze([
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, short: "AQI" },
  { id: "routine", label: "Daily Routine", icon: Clock, short: "Plan" },
  { id: "indoor", label: "Indoor Hacks", icon: Home, short: "Home" },
  { id: "swaps", label: "Eco Swaps", icon: Leaf, short: "Swaps" },
  { id: "whatsapp", label: "Community", icon: Share2, short: "RWA" },
  { id: "ai", label: "AI Co-Pilot", icon: Bot, short: "AI" }
]);

/** Props accepted by `TabButtonList`. */
export interface TabButtonListProps {
  /** Currently active section tab identifier. */
  readonly activeTab: TabId;
  /** Callback switching the active section tab. */
  readonly setActiveTab: (tab: TabId) => void;
  /** Keyboard arrow/Home/End navigation handler for tab buttons. */
  readonly handleTabKeyDown: (e: React.KeyboardEvent, id: TabId, prefix: string) => void;
  /** DOM `id` prefix distinguishing mobile and desktop tab buttons. */
  readonly idPrefix: string;
  /** Whether to render compact mobile pill layout instead of full sidebar rows. */
  readonly mobile?: boolean;
}

/**
 * Memoized list of WAI-ARIA `role="tab"` buttons shared by mobile and desktop navigation.
 *
 * @param props - Active tab state, handlers, id prefix, and layout mode flag.
 * @returns Fragment containing all six accessible tab button elements.
 */
export const TabButtonList = React.memo(function TabButtonList({
  activeTab,
  setActiveTab,
  handleTabKeyDown,
  idPrefix,
  mobile = false
}: TabButtonListProps): React.ReactElement {
  return (
    <>
      {NAV_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={`${idPrefix}-${tab.id}`}
            id={`${idPrefix}-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={isActive ? `panel-${tab.id}` : undefined}
            tabIndex={isActive ? 0 : -1}
            onClick={() => setActiveTab(tab.id)}
            onKeyDown={(e) => handleTabKeyDown(e, tab.id, idPrefix)}
            className={
              mobile
                ? `flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-teal-700 text-white shadow-[0_0_12px_rgba(15,118,110,0.4)]"
                      : "text-zinc-300 hover:bg-elevated"
                  }`
                : `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? "bg-teal-700 text-white shadow-[0_0_14px_rgba(15,118,110,0.4)] font-semibold"
                      : "text-zinc-200 hover:bg-elevated hover:text-white"
                  }`
            }
          >
            <Icon size={mobile ? 15 : 16} aria-hidden="true" />
            <span className={mobile ? "text-[11px] leading-tight" : ""}>
              {mobile ? tab.short : tab.label}
            </span>
          </button>
        );
      })}
    </>
  );
});
