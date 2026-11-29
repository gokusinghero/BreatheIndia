import type React from "react";
import { Shield, Trash2, X } from "lucide-react";
import { UI_ELEVATED_CARD, UI_PRIMARY_BUTTON } from "../../constants/uiClasses";
import { Modal } from "../common/Modal";

/** Props accepted by `PrivacyModal`. */
export interface PrivacyModalProps {
  /** Whether the privacy & data-control modal dialog is open. */
  readonly isOpen: boolean;
  /** Callback closing the privacy modal dialog. */
  readonly onClose: () => void;
  /** Callback erasing all `bs_*` keys from browser `localStorage` and resetting volatile state. */
  readonly onClearAllData: () => void;
}

/**
 * Privacy & transparency modal detailing zero server tracking, session-only Gemini key handling,
 * and one-click localStorage wipe.
 *
 * @param props - Modal visibility, close callback, and clear-all-data handler.
 * @returns Accessible privacy & scientific transparency dialog element.
 */
export function PrivacyModal({
  isOpen,
  onClose,
  onClearAllData
}: PrivacyModalProps): React.ReactElement {
  return (
    <Modal isOpen={isOpen} onClose={onClose} titleId="privacy-modal-title" maxWidthClass="max-w-lg">
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield size={18} className="text-teal-300" aria-hidden="true" />
          <h2 id="privacy-modal-title" className="font-display font-bold text-zinc-100">
            Privacy, Data Control &amp; Scientific Transparency
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close privacy dialog"
          className="p-1.5 rounded-xl text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="p-5 space-y-4 text-xs text-zinc-200 leading-relaxed">
        <div className={`p-3.5 ${UI_ELEVATED_CARD} space-y-1.5`}>
          <p className="font-semibold text-teal-200">1. Local-Only Household Preferences</p>
          <p className="text-zinc-300">
            Your city, lifestyle toggles, bedroom size, and RWA pledges stay exclusively in your browser&apos;s{" "}
            <code className="text-teal-200">localStorage</code> under the <code className="text-teal-200">bs_*</code> namespace. Zero analytics trackers or cookies are used.
          </p>
        </div>

        <div className={`p-3.5 ${UI_ELEVATED_CARD} space-y-1.5`}>
          <p className="font-semibold text-teal-200">2. Optional Gemini API Key (Memory Only)</p>
          <p className="text-zinc-300">
            If you supply a Gemini API key in AI Co-Pilot, it stays solely in volatile React state, is transmitted via the{" "}
            <code className="text-teal-200">x-goog-api-key</code> header directly to Google, and is never written to storage or URLs.
          </p>
        </div>

        <div className={`p-3.5 ${UI_ELEVATED_CARD} space-y-1.5`}>
          <p className="font-semibold text-teal-200">3. Health &amp; Environmental Disclaimer</p>
          <p className="text-zinc-300">
            AQI telemetry comes from Open-Meteo atmospheric models; exposure math follows Berkeley Earth (22 µg/m³ = 1 cig) and CPCB GRAP guidelines. Not a substitute for medical advice.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              onClearAllData();
              onClose();
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 font-semibold cursor-pointer"
          >
            <Trash2 size={13} aria-hidden="true" />
            <span>Clear All Local Data</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2 ${UI_PRIMARY_BUTTON}`}
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
