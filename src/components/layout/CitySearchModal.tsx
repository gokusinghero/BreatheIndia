import type React from "react";
import { useRef } from "react";
import { Loader2, MapPin, Navigation, Search, X } from "lucide-react";
import { MAX_CITY_NAME_LEN } from "../../constants/scientific";
import { UI_ELEVATED_CARD, UI_INPUT_FIELD } from "../../constants/uiClasses";
import { useCitySearch } from "../../hooks/useCitySearch";
import type { City } from "../../types/telemetry";
import { sanitizeLiveInput } from "../../utils/security";
import { Modal } from "../common/Modal";

/** Props accepted by `CitySearchModal`. */
export interface CitySearchModalProps {
  /** Whether the city search modal dialog is open. */
  readonly isOpen: boolean;
  /** Callback closing the city search modal dialog. */
  readonly onClose: () => void;
  /** Callback invoked when the user selects a city station. */
  readonly onSelectCity: (city: City) => void;
  /** Callback triggering browser geolocation detection. */
  readonly onDetectGPS: () => void;
}

/**
 * Accessible city search dialog combining curated Indian stations with live Open-Meteo geocoding.
 *
 * @param props - Modal open state, close handler, city selection, and GPS callbacks.
 * @returns Accessible city search modal element.
 */
export function CitySearchModal({
  isOpen,
  onClose,
  onSelectCity,
  onDetectGPS
}: CitySearchModalProps): React.ReactElement {
  const { query, setQuery, searching, searchErr, displayedList } = useCitySearch(isOpen);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      titleId="city-search-title"
      maxWidthClass="max-w-lg"
      initialFocusRef={searchInputRef}
    >
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin size={18} className="text-teal-300" aria-hidden="true" />
          <h2 id="city-search-title" className="font-display font-bold text-zinc-100">
            Select Indian City or Global Station
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close city search dialog"
          className="p-1.5 rounded-xl text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="p-4 space-y-4">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-3.5 text-zinc-300" aria-hidden="true" />
          <label htmlFor="city-search-input" className="sr-only">
            Search Indian city
          </label>
          <input
            ref={searchInputRef}
            id="city-search-input"
            type="text"
            value={query}
            maxLength={MAX_CITY_NAME_LEN}
            onChange={(e) => setQuery(sanitizeLiveInput(e.target.value, MAX_CITY_NAME_LEN))}
            placeholder="Search Delhi, Gurugram, Noida, Mumbai, Kolkata..."
            className={`w-full pl-10 pr-4 py-2.5 text-sm ${UI_INPUT_FIELD}`}
          />
          {searching && (
            <Loader2
              size={16}
              className="absolute right-3.5 top-3.5 animate-spin text-teal-300"
              aria-hidden="true"
            />
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onDetectGPS();
            onClose();
          }}
          className="w-full py-2.5 px-3 rounded-xl bg-teal-950/60 hover:bg-teal-900/60 border border-teal-500/40 text-xs font-semibold text-teal-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Navigation size={14} aria-hidden="true" />
          <span>Auto-Detect My Live GPS Air Quality</span>
        </button>

        {searchErr && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200"
          >
            Live geocoding unavailable: {searchErr}
          </div>
        )}

        <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
          {displayedList.map((item, idx) => (
            <button
              key={`${item.name}-${item.lat}-${idx}`}
              type="button"
              onClick={() => {
                onSelectCity(item);
                onClose();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl ${UI_ELEVATED_CARD} hover:bg-[#1F2C28] text-left cursor-pointer transition-colors`}
            >
              <span className="block">
                <span className="block text-sm font-semibold text-zinc-100">{item.name}</span>
                <span className="block text-xs text-zinc-300">
                  {item.state}
                  {item.country ? `, ${item.country}` : ""}
                </span>
              </span>
              <span className="text-[11px] font-mono text-teal-300">
                {item.lat.toFixed(2)}, {item.lon.toFixed(2)}
              </span>
            </button>
          ))}
          {displayedList.length === 0 && !searching && (
            <p className="text-center text-xs text-zinc-300 py-6">No matching stations found.</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
