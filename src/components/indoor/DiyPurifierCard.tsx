import React, { useState } from "react";
import { Bot, ChevronDown, ChevronUp, Gauge, Wrench } from "lucide-react";
import { PURIFIER_BENCHMARK, SCIENTIFIC_CONSTANTS, computeDiy3YrSavings } from "../../constants/scientific";
import { UI_AMBER_BADGE, UI_CANVAS_PANEL, UI_PRIMARY_BUTTON } from "../../constants/uiClasses";
import type { RoomAchStats } from "../../types/household";
import { SectionCard } from "../common/SectionCard";

const DIY_BUILD_STEPS = Object.freeze([
  { step: "STEP 1 • PARTS", text: "12-inch 300mm sweep high-RPM square frame exhaust fan (₹1,100) + cylindrical/flat H13 HEPA replacement cartridge (₹650) + wide cloth tape (₹50)." },
  { step: "STEP 2 • SEAL", text: "Mount the HEPA filter flush against the intake side of the fan shroud and seal all 4 perimeter edges tightly so bypass leakage is 0%." },
  { step: "STEP 3 • PLACEMENT", text: "Elevate on a stool in the bedroom corner 1 foot from walls. Run High for 30 minutes before bedtime, then switch to Low overnight." }
]);

const MAX_DISPLAY_BAR_MINUTES = 60;
const ROOM_SQFT_STEP = 10;
const DIY_SAVINGS_3YR = computeDiy3YrSavings();
const DIY_INITIAL_LABEL = PURIFIER_BENCHMARK.DIY_INITIAL_RS.toLocaleString("en-IN");

/** Props accepted by `DiyPurifierCard`. */
export interface DiyPurifierCardProps {
  /** Selected bedroom floor area in square feet. */
  readonly roomSqFt: number;
  /** React state setter updating bedroom square footage. */
  readonly setRoomSqFt: React.Dispatch<React.SetStateAction<number>>;
  /** Computed room volume, Air Changes per Hour (ACH), and clean-down time. */
  readonly roomAchStats: RoomAchStats;
  /** Callback opening AI Co-Pilot with a purifier TCO comparison prompt. */
  readonly onAskAi: (topic: string) => void;
}

/**
 * ₹1,800 DIY HEPA purifier guide + live bedroom Air-Changes-Per-Hour calculator.
 *
 * @param props - Bedroom area state, computed ACH metrics, and AI TCO callback.
 * @returns Section card containing DIY build guide and live ACH calculator.
 */
export const DiyPurifierCard = React.memo(function DiyPurifierCard({
  roomSqFt,
  setRoomSqFt,
  roomAchStats,
  onAskAi
}: DiyPurifierCardProps): React.ReactElement {
  const [showDiySteps, setShowDiySteps] = useState(false);
  const cleanDownPct = Math.min(100, Math.round((roomAchStats.cleanCycleMins / MAX_DISPLAY_BAR_MINUTES) * 100));

  return (
    <SectionCard ariaLabelledBy="diy-purifier-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className={UI_AMBER_BADGE}>
            Frugal Clean-Air Engineering
          </span>
          <h3 id="diy-purifier-heading" className="font-display text-lg md:text-xl font-bold text-white mt-2 flex items-center gap-2">
            <Wrench size={18} className="text-teal-300" aria-hidden="true" />
            <span>₹{DIY_INITIAL_LABEL} DIY HEPA Purifier + Room ACH Calculator</span>
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onAskAi(`Compare DIY ₹${PURIFIER_BENCHMARK.DIY_INITIAL_RS} HEPA vs commercial purifier for a ${roomSqFt} sq ft room`)}
            className={`px-3.5 py-2 flex items-center gap-1.5 ${UI_PRIMARY_BUTTON}`}
          >
            <Bot size={13} aria-hidden="true" />
            <span>Ask AI TCO</span>
          </button>
          <button
            type="button"
            aria-expanded={showDiySteps}
            onClick={() => setShowDiySteps((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl bg-elevated hover:bg-[#1F2C28] border border-zinc-700 text-xs font-semibold text-zinc-100 flex items-center gap-1.5 cursor-pointer"
          >
            <span>{showDiySteps ? "Hide Build Steps" : "Show 5-Min Build Guide"}</span>
            {showDiySteps ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {showDiySteps && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {DIY_BUILD_STEPS.map((item) => (
            <div key={item.step} className={`p-3.5 ${UI_CANVAS_PANEL} space-y-1`}>
              <p className="text-[11px] font-mono font-bold text-teal-200">{item.step}</p>
              <p className="text-xs text-zinc-200 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      )}

      <div className="p-4 rounded-2xl bg-canvas/90 border border-zinc-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="room-sqft-slider" className="text-xs font-semibold text-zinc-100 flex items-center gap-1.5">
            <Gauge size={14} className="text-teal-300" aria-hidden="true" />
            <span>Room Volume &amp; Clean-Down Speed:</span>
          </label>
          <span className="font-mono text-xs font-bold text-teal-200">
            {roomSqFt} sq ft ({roomAchStats.volumeM3} m³)
          </span>
        </div>

        <input
          id="room-sqft-slider"
          type="range"
          min={SCIENTIFIC_CONSTANTS.MIN_ROOM_SQFT}
          max={SCIENTIFIC_CONSTANTS.MAX_ROOM_SQFT}
          step={ROOM_SQFT_STEP}
          value={roomSqFt}
          aria-valuetext={`${roomSqFt} square feet`}
          onChange={(e) => setRoomSqFt(Number(e.target.value))}
          className="w-full accent-teal-400 cursor-pointer"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-xl bg-surface border border-zinc-800">
            <p className="text-[11px] text-zinc-300">Clean Cycles/Hr</p>
            <p className="font-display text-2xl font-bold text-teal-300">{roomAchStats.ach} ACH</p>
          </div>
          <div className="p-3 rounded-xl bg-surface border border-zinc-800">
            <p className="text-[11px] text-zinc-300">90% Clean-Down</p>
            <p className="font-display text-2xl font-bold text-zinc-100">{roomAchStats.cleanCycleMins} min</p>
          </div>
          <div className="p-3 rounded-xl bg-surface border border-zinc-800">
            <p className="text-[11px] text-zinc-300">CADR Flow</p>
            <p className="font-display text-2xl font-bold text-zinc-100">{PURIFIER_BENCHMARK.DIY_CADR} m³/h</p>
          </div>
          <div className="p-3 rounded-xl bg-surface border border-zinc-800">
            <p className="text-[11px] text-zinc-300">3-Yr Savings</p>
            <p className="font-display text-2xl font-bold text-teal-300">
              ₹{DIY_SAVINGS_3YR.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Bedroom 90% clean-down duration"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={cleanDownPct}
          className="h-2 rounded-full bg-surface overflow-hidden border border-zinc-800"
        >
          <div className="h-full bg-teal-500 rounded-full" style={{ width: `${cleanDownPct}%` }} />
        </div>
      </div>
    </SectionCard>
  );
});
