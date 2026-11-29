/**
 * RWA society-scale pollution reduction and WhatsApp circular builders.
 * @module utils/rwaMetrics
 */

import { SCIENTIFIC_CONSTANTS } from "./metrics.js";
import { sanitizeText } from "./security.js";

/** Default fallback name when society name is blank or whitespace. */
export const DEFAULT_SOCIETY_FALLBACK = "Our Society";

/** Maximum allowed characters for a society / RWA name. */
export const MAX_SOCIETY_NAME_LENGTH = 80;

/**
 * Documented society-scale scaling, emission, and health-impact constants for RWA metrics.
 */
export const RWA_CONSTANTS = {
  MIN_FLAT_COUNT: 1,
  MAX_FLAT_COUNT: 500,
  DEFAULT_FLAT_COUNT: 40,
  DEFAULT_INITIAL_FLAT_COUNT: 60,
  FLATS_PER_GATE: 30,
  DAYS_PER_MONTH: 30,
  DAMP_MOP_PM25_KG_PER_FLAT_MONTH: 0.18,
  LEAF_BURN_PM25_KG_PER_GATE_MONTH: 12,
  NO_IDLING_PM25_KG_PER_FLAT_MONTH: 0.12,
  GUARD_HEATER_CO2_KG_PER_GATE_MONTH: 320,
  LEAF_BURN_CO2_KG_PER_GATE_MONTH: 180,
  NO_IDLING_CO2_KG_PER_FLAT_MONTH: 14,
  HOUSEHOLD_CO2_SPILLOVER_SHARE: 0.4,
  AVG_RESIDENTS_PER_FLAT: 3.5,
  DOCTOR_VISIT_PM_FACTOR: 0.65,
  DOCTOR_VISIT_FLAT_FACTOR: 0.12,
  PCT_DIVISOR: 100
};

/**
 * Compute RWA society-scale impact metrics from flat count and active pledges.
 * @param {number} flatCount
 * @param {object} [rwaPledges={}]
 * @param {number} [totalCo2SavedMonth=0]
 * @param {number} [exposureDropPct=0]
 * @returns {{ gates: number, totalPmSavedKgMonth: number, co2SavedKgMonth: number, cleanAirPersonDays: number, doctorVisitsAverted: number }}
 */
export function computeRwaMetrics(
  flatCount,
  rwaPledges = {},
  totalCo2SavedMonth = 0,
  exposureDropPct = 0
) {
  const R = RWA_CONSTANTS;
  const safeFlats = Math.max(
    R.MIN_FLAT_COUNT,
    Math.min(R.MAX_FLAT_COUNT, Number(flatCount || R.DEFAULT_FLAT_COUNT))
  );
  const gates = Math.max(1, Math.ceil(safeFlats / R.FLATS_PER_GATE));
  const heaterPmSavedKgMonth = rwaPledges.guardHeaters
    ? gates * SCIENTIFIC_CONSTANTS.GUARD_HEATER_PM25_KG_NIGHT * R.DAYS_PER_MONTH
    : 0;
  const dampDustSavedKgMonth = rwaPledges.dampMopping
    ? safeFlats * R.DAMP_MOP_PM25_KG_PER_FLAT_MONTH
    : 0;
  const leafPmSavedKgMonth = rwaPledges.noLeafBurning
    ? gates * R.LEAF_BURN_PM25_KG_PER_GATE_MONTH
    : 0;
  const idlingPmSavedKgMonth = rwaPledges.noIdling
    ? safeFlats * R.NO_IDLING_PM25_KG_PER_FLAT_MONTH
    : 0;

  const totalPmSavedKgMonth = +(
    heaterPmSavedKgMonth +
    dampDustSavedKgMonth +
    leafPmSavedKgMonth +
    idlingPmSavedKgMonth
  ).toFixed(1);

  const co2SavedKgMonth = Math.round(
    (rwaPledges.guardHeaters ? gates * R.GUARD_HEATER_CO2_KG_PER_GATE_MONTH : 0) +
      (rwaPledges.noLeafBurning ? gates * R.LEAF_BURN_CO2_KG_PER_GATE_MONTH : 0) +
      (rwaPledges.noIdling ? safeFlats * R.NO_IDLING_CO2_KG_PER_FLAT_MONTH : 0) +
      safeFlats * (totalCo2SavedMonth * R.HOUSEHOLD_CO2_SPILLOVER_SHARE)
  );

  const cleanAirPersonDays = Math.round(
    safeFlats * R.AVG_RESIDENTS_PER_FLAT * R.DAYS_PER_MONTH * (exposureDropPct / R.PCT_DIVISOR)
  );
  const doctorVisitsAverted = Math.max(
    1,
    Math.round(totalPmSavedKgMonth * R.DOCTOR_VISIT_PM_FACTOR + safeFlats * R.DOCTOR_VISIT_FLAT_FACTOR)
  );

  return {
    gates,
    totalPmSavedKgMonth,
    co2SavedKgMonth,
    cleanAirPersonDays,
    doctorVisitsAverted
  };
}

/**
 * Build ready-to-send WhatsApp society and family broadcast circulars.
 */
export function buildWhatsAppBroadcasts({
  societyName,
  flatCount,
  city,
  effectiveAirData,
  aqiCategory,
  rwaPledges,
  rwaMetrics,
  metrics,
  safestWindowLabel
}) {
  const safeSociety = sanitizeText(societyName, MAX_SOCIETY_NAME_LENGTH) || DEFAULT_SOCIETY_FALLBACK;
  const activeCount = Object.values(rwaPledges).filter(Boolean).length;

  return [
    {
      id: "rwaCircular",
      title: "Full RWA Clean-Air Resolution Circular",
      purpose: `Mobilize all ${flatCount} flats in ${safeSociety} with quantified pollution impact`,
      text:
        `*${safeSociety} — Winter Clean-Air Action Circular*\n` +
        `City: ${city.name} AQI: *${effectiveAirData.aqi} (${aqiCategory.status})*\n\n` +
        `By adopting ${activeCount} society-wide steps across ${flatCount} flats:\n` +
        `- *${rwaMetrics.totalPmSavedKgMonth} kg* of toxic PM2.5 prevented/month\n` +
        `- *${rwaMetrics.co2SavedKgMonth} kg* CO2 saved monthly\n\n` +
        `Proposed Actions:\n` +
        `${rwaPledges.guardHeaters ? "• Pool ₹150/flat for 800W guard heaters (stops 2.4 kg PM2.5/gate/night from scrap fires)\n" : ""}` +
        `${rwaPledges.dampMopping ? "• Mandate damp mopping (Geela Pocha) instead of dry jhadu in lobbies\n" : ""}` +
        `${rwaPledges.noLeafBurning ? "• Strict ban on dry leaf & waste burning; compost garden litter\n" : ""}` +
        `${rwaPledges.noIdling ? "• Enforce engine-off No-Idling rule at society entry gates\n" : ""}` +
        `\nReply 'YES' to co-sponsor!`
    },
    {
      id: "moppingNotice",
      title: "Estate Manager: Damp Mopping Mandate",
      purpose: "Stop dry broom micro-dust resuspension in corridors & basements",
      text:
        `*NOTICE TO ESTATE MANAGER & HOUSEKEEPING (${safeSociety})*\n` +
        `Due to ${aqiCategory.status} air quality in ${city.name} (AQI ${effectiveAirData.aqi}):\n` +
        `1. STOP all dry broom sweeping (Jhadu) in tower lobbies and corridors — it kicks fine PM2.5 back into children's lungs.\n` +
        `2. MANDATE damp mopping (Geela Pocha) twice daily.\n` +
        `Thank you for protecting our building's indoor air!`
    },
    {
      id: "familyWarning",
      title: "Family Smog Alert & Safe Routine",
      purpose: "Alert family group with today's cigarette equivalence & safest window",
      text:
        `*Family Air Alert (${city.name} AQI ${effectiveAirData.aqi})*\n` +
        `Outdoor air today = smoking *${metrics.outdoorCigarettes} cigarettes/day*.\n` +
        `• Morning walk: Shift indoors until *${safestWindowLabel}* (safest airing window).\n` +
        `• Commute: Wear tight-fit N95 & keep car vents on Recirculate.\n` +
        `• Evening: Run kitchen chimney 5 mins before tadka & skip agarbatti smoke.\n` +
        `Stay safe!`
    }
  ];
}
