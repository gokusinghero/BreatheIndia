import React, { useMemo } from "react";
import { CheckCircle2 } from "lucide-react";
import { usePreferences, useTelemetry, useUi } from "../../context/AirPulseContext.jsx";
import { buildWhatsAppBroadcasts } from "../../utils/metrics.js";
import CopyButton from "../common/CopyButton.jsx";
import SectionCard from "../common/SectionCard.jsx";
import SocietyNameInput from "../common/SocietyNameInput.jsx";
import WhatsAppLink from "../common/WhatsAppLink.jsx";

const RWA_PLEDGE_ITEMS = [
  { key: "guardHeaters", label: "Guard Electric Heaters" },
  { key: "dampMopping", label: "Corridor Geela Pocha" },
  { key: "noLeafBurning", label: "Ban Leaf/Trash Fires" },
  { key: "noIdling", label: "No-Idling Gate Zone" }
];

/**
 * RWA Collective Impact Calculator section with flat slider and pledge toggles.
 */
function RwaCalculatorSection({
  societyName,
  setSocietyName,
  flatCount,
  setFlatCount,
  rwaPledges,
  setRwaPledges,
  rwaMetrics
}) {
  return (
    <SectionCard className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-zinc-800">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
            Neighborhood Multiplier Engine
          </span>
          <h2 className="font-display font-extrabold text-lg text-zinc-100 mt-0.5">
            Community &amp; RWA Collective Impact Calculator
          </h2>
          <p className="text-xs text-zinc-300">
            See how mobilizing your apartment society multiplies individual clean-air choices
          </p>
        </div>
        <SocietyNameInput
          id="community-society-name"
          value={societyName}
          onChange={setSocietyName}
          className="w-full md:w-60"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-6 space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="community-flats-slider" className="text-zinc-200 font-semibold">
                Participating Households / Flats
              </label>
              <span className="font-mono font-black text-emerald-300 text-sm">
                {flatCount} Flats (~{rwaMetrics.gates} Gate{rwaMetrics.gates > 1 ? "s" : ""})
              </span>
            </div>
            <input
              id="community-flats-slider"
              type="range"
              min="1"
              max="200"
              aria-valuetext={`${flatCount} flats`}
              value={flatCount}
              onChange={(e) => setFlatCount(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-2" role="group" aria-label="RWA society pledges">
            {RWA_PLEDGE_ITEMS.map((pledge) => {
              const active = !!rwaPledges[pledge.key];
              return (
                <button
                  key={pledge.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setRwaPledges((prev) => ({ ...prev, [pledge.key]: !prev[pledge.key] }))
                  }
                  className={`p-2.5 rounded-xl text-xs font-semibold border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? "bg-emerald-950/60 border-emerald-400 text-zinc-100"
                      : "bg-[#161B19] border-zinc-800 text-zinc-300"
                  }`}
                >
                  <CheckCircle2
                    size={14}
                    aria-hidden="true"
                    className={active ? "text-teal-300 shrink-0" : "text-zinc-300 shrink-0"}
                  />
                  <span>{pledge.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-teal-950/40 border border-zinc-800">
            <span className="text-[11px] font-mono text-teal-300 uppercase block">
              PM2.5 Emissions Prevented
            </span>
            <span className="font-mono font-black text-2xl text-teal-300 block my-1">
              {rwaMetrics.totalPmSavedKgMonth} kg
            </span>
            <span className="text-xs text-zinc-300">per winter month</span>
          </div>
          <div className="p-4 rounded-2xl bg-teal-950/40 border border-zinc-800">
            <span className="text-[11px] font-mono text-teal-300 uppercase block">
              CO₂ Emissions Avoided
            </span>
            <span className="font-mono font-black text-2xl text-teal-300 block my-1">
              {rwaMetrics.co2SavedKgMonth} kg
            </span>
            <span className="text-xs text-zinc-300">collective monthly cut</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#161B19] border border-zinc-800">
            <span className="text-[11px] font-mono text-zinc-300 uppercase block">
              Clean-Air Person-Days
            </span>
            <span className="font-mono font-black text-2xl text-zinc-100 block my-1">
              {rwaMetrics.cleanAirPersonDays.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-300">safer breathing days/mo</span>
          </div>
          <div className="p-4 rounded-2xl bg-[#161B19] border border-zinc-800">
            <span className="text-[11px] font-mono text-zinc-300 uppercase block">
              Clinic Visits Averted
            </span>
            <span className="font-mono font-black text-2xl text-amber-300 block my-1">
              ~{rwaMetrics.doctorVisitsAverted}
            </span>
            <span className="text-xs text-zinc-300">pediatric/senior episodes</span>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

/**
 * 1-Tap WhatsApp Society & Family Broadcasts section.
 */
function BroadcastListSection({ societyName, cityName, aqi, broadcasts, copiedKey, copyToClipboard }) {
  return (
    <SectionCard className="space-y-5">
      <div>
        <h2 className="font-display font-extrabold text-lg text-zinc-100">
          1-Tap WhatsApp Society &amp; Family Broadcasts
        </h2>
        <p className="text-xs text-zinc-300 mt-0.5">
          Auto-populated with {societyName}, {cityName} AQI ({aqi}), and your calculated community impact
        </p>
      </div>

      <div className="space-y-4">
        {broadcasts.map((item) => (
          <div
            key={item.id}
            className="p-4 md:p-5 rounded-2xl bg-[#161B19] border border-zinc-800 space-y-3"
          >
            <div>
              <h3 className="text-xs font-bold text-zinc-100">{item.title}</h3>
              <p className="text-xs text-zinc-300">{item.purpose}</p>
            </div>

            <div className="p-3.5 bg-[#1C2320] rounded-xl border border-zinc-800 text-xs font-mono text-zinc-200 whitespace-pre-line leading-relaxed max-h-40 overflow-y-auto">
              {item.text}
            </div>

            <div className="flex gap-2 pt-1">
              <CopyButton
                copied={copiedKey === item.id}
                label="Copy Message"
                copiedLabel="Copied to Clipboard!"
                onClick={() => copyToClipboard(item.id, item.text)}
                className="flex-1 bg-[#1C2320] hover:bg-[#232C28] text-zinc-100 border border-zinc-800"
              />
              <WhatsAppLink text={item.text} label="Send on WhatsApp" className="text-xs" />
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/**
 * Community Hub, RWA Collective Impact Calculator & WhatsApp Broadcasts Tab.
 */
export default function CommunityTab() {
  const { city, effectiveAirData, aqiCategory, safestWindowLabel } = useTelemetry();
  const {
    metrics,
    societyName,
    setSocietyName,
    flatCount,
    setFlatCount,
    rwaPledges,
    setRwaPledges,
    rwaMetrics
  } = usePreferences();
  const { copiedKey, copyToClipboard } = useUi();

  const broadcasts = useMemo(
    () =>
      buildWhatsAppBroadcasts({
        societyName,
        flatCount,
        city,
        effectiveAirData,
        aqiCategory,
        rwaPledges,
        rwaMetrics,
        metrics,
        safestWindowLabel
      }),
    [
      societyName,
      flatCount,
      city,
      effectiveAirData,
      aqiCategory,
      rwaPledges,
      rwaMetrics,
      metrics,
      safestWindowLabel
    ]
  );

  return (
    <div id="panel-whatsapp" role="tabpanel" aria-label="Community" className="space-y-6 animate-fadeIn">
      <RwaCalculatorSection
        societyName={societyName}
        setSocietyName={setSocietyName}
        flatCount={flatCount}
        setFlatCount={setFlatCount}
        rwaPledges={rwaPledges}
        setRwaPledges={setRwaPledges}
        rwaMetrics={rwaMetrics}
      />
      <BroadcastListSection
        societyName={societyName}
        cityName={city.name}
        aqi={effectiveAirData.aqi}
        broadcasts={broadcasts}
        copiedKey={copiedKey}
        copyToClipboard={copyToClipboard}
      />
    </div>
  );
}
