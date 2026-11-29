import React, { lazy, Suspense, useCallback } from "react";
import { BreatheSafeProvider, useTelemetry, useUi } from "./context/BreatheSafeContext";
import { ErrorBoundary } from "./components/common/ErrorBoundary";
import { CitySearchModal } from "./components/layout/CitySearchModal";
import { HeroBanner } from "./components/layout/HeroBanner";
import { Navbar } from "./components/layout/Navbar";
import { PrivacyModal } from "./components/layout/PrivacyModal";
import { StatusToast } from "./components/layout/StatusToast";
import DashboardTab from "./components/tabs/DashboardTab";
import type { TabId } from "./types/telemetry";
import { getNextTabOnKey } from "./utils/tabNavigation";

const RoutineTab = lazy(() => import("./components/tabs/RoutineTab"));
const IndoorTab = lazy(() => import("./components/tabs/IndoorTab"));
const SwapsTab = lazy(() => import("./components/tabs/SwapsTab"));
const CommunityTab = lazy(() => import("./components/tabs/CommunityTab"));
const AiCopilotTab = lazy(() => import("./components/tabs/AiCopilotTab"));

const TAB_PANELS: Record<TabId, React.ComponentType> = {
  dashboard: DashboardTab,
  routine: RoutineTab,
  indoor: IndoorTab,
  swaps: SwapsTab,
  whatsapp: CommunityTab,
  ai: AiCopilotTab
};

const TAB_FALLBACK = (
  <div
    role="status"
    aria-live="polite"
    className="flex items-center justify-center h-64 text-teal-300 animate-pulse"
  >
    Loading view…
  </div>
);

function BreatheSafeShell(): React.ReactElement {
  const telemetry = useTelemetry();
  const ui = useUi();
  const ActivePanel = TAB_PANELS[ui.activeTab];
  const { setActiveTab, setIsSearchOpen, setIsPrivacyOpen } = ui;

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent, currentId: TabId, idPrefix = "tab") => {
      const targetId = getNextTabOnKey(e.key, currentId);
      if (!targetId) return;
      e.preventDefault();
      setActiveTab(targetId);
      document.getElementById(`${idPrefix}-${targetId}`)?.focus();
    },
    [setActiveTab]
  );

  const handleOpenSearch = useCallback(() => setIsSearchOpen(true), [setIsSearchOpen]);
  const handleCloseSearch = useCallback(() => setIsSearchOpen(false), [setIsSearchOpen]);
  const handleOpenPrivacy = useCallback(() => setIsPrivacyOpen(true), [setIsPrivacyOpen]);
  const handleClosePrivacy = useCallback(() => setIsPrivacyOpen(false), [setIsPrivacyOpen]);

  return (
    <div className="min-h-screen bg-canvas text-zinc-100 font-sans pb-20 relative">
      <StatusToast message={ui.toastMsg} />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-teal-700 focus:text-white focus:text-xs focus:font-bold"
      >
        Skip to main content
      </a>

      <div className="max-w-7xl mx-auto px-4 pt-4 lg:pt-6 lg:grid lg:grid-cols-[270px_1fr] lg:gap-6 items-start">
        <Navbar
          activeTab={ui.activeTab}
          setActiveTab={setActiveTab}
          handleTabKeyDown={handleTabKeyDown}
          city={telemetry.city}
          onOpenSearch={handleOpenSearch}
          onDetectGPS={telemetry.handleDetectGPS}
          loading={telemetry.loading}
        />

        <div className="min-w-0 space-y-6 mt-4 lg:mt-0">
          <HeroBanner
            city={telemetry.city}
            onSelectCity={telemetry.handleSelectCity}
            onOpenSearch={handleOpenSearch}
          />

          <main id="main-content" tabIndex={-1} className="space-y-6 outline-none">
            <Suspense fallback={TAB_FALLBACK}>
              <ActivePanel />
            </Suspense>
          </main>

          <footer className="pt-6 border-t border-zinc-800 text-xs text-zinc-300 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>
              BreatheSafe India — Transparent exposure math (Berkeley Earth 22 µg/m³ = 1 cig, 12 m³/day tidal volume).
            </p>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={handleOpenPrivacy}
              className="text-teal-300 hover:text-white underline underline-offset-4 font-semibold cursor-pointer"
            >
              Privacy, Terms &amp; Clear Data
            </button>
          </footer>
        </div>
      </div>

      <CitySearchModal
        isOpen={ui.isSearchOpen}
        onClose={handleCloseSearch}
        onSelectCity={telemetry.handleSelectCity}
        onDetectGPS={telemetry.handleDetectGPS}
      />

      <PrivacyModal
        isOpen={ui.isPrivacyOpen}
        onClose={handleClosePrivacy}
        onClearAllData={ui.handleClearAllData}
      />
    </div>
  );
}

/**
 * Root BreatheSafe India application component wrapped in ErrorBoundary and Context Provider.
 *
 * @returns Root application shell element.
 */
export default function BreatheSafeApp(): React.ReactElement {
  return (
    <ErrorBoundary>
      <BreatheSafeProvider>
        <BreatheSafeShell />
      </BreatheSafeProvider>
    </ErrorBoundary>
  );
}
