import type React from "react";
import { useMemo } from "react";
import { Building2, Users } from "lucide-react";
import { RWA_CONSTANTS } from "../../constants/scientific";
import { UI_ELEVATED_CARD, UI_TEAL_BADGE } from "../../constants/uiClasses";
import { usePreferences, useTelemetry, useUi } from "../../context/BreatheSafeContext";
import type { RwaPledgeKey } from "../../types/household";
import { buildWhatsAppBroadcasts } from "../../utils/rwaMetrics";
import { SectionCard } from "../common/SectionCard";
import { SocietyNameInput } from "../common/SocietyNameInput";
import { WhatsAppBroadcastGrid } from "./WhatsAppBroadcastGrid";

const FLATS_STEP = 20;

interface PledgeOption {
  readonly key: RwaPledgeKey;
  readonly title: string;
  readonly desc: string;
}

function buildPledgeOptions(costPerFlatHeater: number, flatCount: number): readonly PledgeOption[] {
  return [
    {
      key: "guardHeaters",
      title: "Guard Cabin Electric Heaters",
      desc: `Pool ~₹${costPerFlatHeater}/flat (at ${flatCount} flats) to eliminate scrap wood fires at society gates (-2.4 kg PM2.5/gate/night).`
    },
    { key: "dampMopping", title: "Corridor Damp Mopping", desc: "Ban dry jhadu sweeping across driveways, lobbies, and lifts." },
    { key: "noLeafBurning", title: "Zero Leaf Burning + Compost", desc: "Convert winter garden dry-leaf piles into society mulch compost pits." },
    { key: "noIdling", title: "No-Idling Gate Zone", desc: "Switch off school bus, delivery van, and private car engines at pick-up bays." }
  ];
}

/**
 * Community & RWA Multiplier tab with interactive society scale calculator and one-click WhatsApp circulars.
 *
 * @returns Community RWA calculator and WhatsApp circulars tab panel.
 */
export default function CommunityTab(): React.ReactElement {
  const telemetry = useTelemetry();
  const prefs = usePreferences();
  const ui = useUi();

  const pledgeOptions = useMemo(
    () => buildPledgeOptions(prefs.rwaMetrics.costPerFlatHeater, prefs.rwaMetrics.flatCount),
    [prefs.rwaMetrics.costPerFlatHeater, prefs.rwaMetrics.flatCount]
  );

  const broadcasts = useMemo(
    () =>
      buildWhatsAppBroadcasts({
        city: telemetry.city,
        airData: telemetry.effectiveAirData,
        metrics: prefs.metrics,
        rwaMetrics: prefs.rwaMetrics,
        safestWindow: telemetry.safestWindowLabel,
        societyName: prefs.societyName
      }),
    [telemetry.city, telemetry.effectiveAirData, prefs.metrics, prefs.rwaMetrics, telemetry.safestWindowLabel, prefs.societyName]
  );

  return (
    <div id="panel-whatsapp" role="tabpanel" aria-labelledby="tab-whatsapp" className="space-y-6">
      <SectionCard ariaLabelledBy="rwa-calculator-heading" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className={UI_TEAL_BADGE}>Society Multiplier Engine</span>
            <h2 id="rwa-calculator-heading" className="font-display text-xl md:text-2xl font-bold text-white mt-2 flex items-center gap-2">
              <Building2 size={20} className="text-teal-300" aria-hidden="true" />
              <span>RWA Neighborhood Clean-Air Calculator</span>
            </h2>
          </div>

          <div className="flex gap-3 text-center">
            <div className="px-4 py-2 rounded-2xl bg-teal-950/60 border border-teal-500/40">
              <p className="text-[11px] text-zinc-300">Monthly PM2.5 Stopped</p>
              <p className="font-display text-xl font-bold text-teal-200">{prefs.rwaMetrics.totalPmSavedKgMonth} kg</p>
            </div>
            <div className={`px-4 py-2 ${UI_ELEVATED_CARD}`}>
              <p className="text-[11px] text-zinc-300">CO₂ Avoided</p>
              <p className="font-display text-xl font-bold text-zinc-100">{prefs.rwaMetrics.co2SavedKgMonth} kg/mo</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <SocietyNameInput id="rwa-society-name" value={prefs.societyName} onChange={prefs.setSocietyName} />
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <label htmlFor="rwa-flat-count" className="text-zinc-200 flex items-center gap-1.5">
                <Users size={13} className="text-teal-300" aria-hidden="true" />
                <span>Apartments / Flats in Society:</span>
              </label>
              <span className="font-mono font-bold text-teal-200">
                {prefs.flatCount} flats ({prefs.rwaMetrics.gates} gates)
              </span>
            </div>
            <input
              id="rwa-flat-count"
              type="range"
              min={RWA_CONSTANTS.MIN_FLATS}
              max={RWA_CONSTANTS.MAX_FLATS}
              step={FLATS_STEP}
              value={prefs.flatCount}
              aria-valuetext={`${prefs.flatCount} flats`}
              onChange={(e) => prefs.setFlatCount(Number(e.target.value))}
              className="w-full accent-teal-400 cursor-pointer"
            />
          </div>
        </div>

        <fieldset className="border-0 p-0 m-0 space-y-2">
          <legend className="text-xs font-semibold text-zinc-200">Collective Society Pledges</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pledgeOptions.map((p) => {
              const active = prefs.rwaPledges[p.key];
              return (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => prefs.setRwaPledges((prev) => ({ ...prev, [p.key]: !prev[p.key] }))}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    active ? "bg-teal-950/45 border-teal-500/45" : "bg-elevated border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-xs text-white">{p.title}</span>
                    <span className="font-mono text-[11px] text-teal-200">{active ? "ACTIVE" : "OFF"}</span>
                  </span>
                  <span className="block text-xs text-zinc-300 mt-1">{p.desc}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </SectionCard>

      <WhatsAppBroadcastGrid broadcasts={broadcasts} copiedId={ui.copiedId} onCopy={ui.copyToClipboard} />
    </div>
  );
}
