/**
 * Society-scale Resident Welfare Association (RWA) mitigation math and WhatsApp broadcast builders.
 */

import {
  DEFAULT_SOCIETY_FALLBACK,
  MAX_CITY_NAME_LEN,
  MAX_SOCIETY_NAME_LENGTH,
  RWA_CONSTANTS,
  SCIENTIFIC_CONSTANTS
} from "../constants/scientific";
import type { PersonalMetrics, RwaMetrics, RwaPledgesMap } from "../types/household";
import type { AirData, City } from "../types/telemetry";
import { clampBoundedNumber } from "./exposureMath";
import { sanitizeText } from "./security";

/** Single ready-to-forward WhatsApp circular item targeting a society audience. */
export interface WhatsAppBroadcastItem {
  /** Unique identifier for copy-state tracking. */
  readonly id: string;
  /** Target society stakeholder group label. */
  readonly audience: string;
  /** Formatted WhatsApp message payload ready for sharing. */
  readonly message: string;
}

/** Input parameters required to synthesize localized WhatsApp circular messages. */
export interface WhatsAppBroadcastParams {
  /** Active monitoring city profile. */
  readonly city: City;
  /** Active ambient or simulated air quality telemetry. */
  readonly airData: AirData;
  /** Computed household exposure and cigarette-equivalence metrics. */
  readonly metrics: PersonalMetrics;
  /** Computed society-wide RWA impact metrics. */
  readonly rwaMetrics: RwaMetrics;
  /** Formatted diurnal safest ventilation window label. */
  readonly safestWindow: string;
  /** User-entered residential society name. */
  readonly societyName: string;
}

function computeMonthlyCo2Saved(
  vehiclesShifted: number,
  gates: number,
  rwaPledges: Partial<RwaPledgesMap>
): number {
  const R = RWA_CONSTANTS;
  return Math.round(
    vehiclesShifted * R.DAYS_PER_MONTH * R.DAILY_COMMUTE_CO2_KG +
      (rwaPledges.guardHeaters ? gates * R.GUARD_FIRE_CO2_KG_MONTH : 0) +
      (rwaPledges.noLeafBurning ? R.LEAF_COMPOST_CO2_KG_MONTH * gates : 0) +
      (rwaPledges.noIdling ? vehiclesShifted * R.DAYS_PER_MONTH * R.NO_IDLING_CO2_KG_VEHICLE_DAY : 0)
  );
}

/**
 * Compute aggregate society-wide RWA particulate and CO2 prevention metrics.
 *
 * @param flatCount - Number of apartment flats participating in the society.
 * @param rwaPledges - Active society-wide mitigation pledge toggles.
 * @returns Computed RWA pollution prevention, CO2 savings, and per-flat heater cost metrics.
 */
export function computeRwaMetrics(flatCount: number, rwaPledges: Partial<RwaPledgesMap>): RwaMetrics {
  const R = RWA_CONSTANTS;
  const safeFlats = clampBoundedNumber(flatCount, R.DEFAULT_FLATS, R.MIN_FLATS, R.MAX_FLATS);
  const gates = Math.max(1, Math.round(safeFlats / R.FLATS_PER_GATE));
  const vehiclesShifted = Math.max(1, Math.round(safeFlats * R.CARPOOL_SHARE_RATE));
  const pledgeCount = Object.values(rwaPledges).filter(Boolean).length;
  const householdsWetMop = Math.round(safeFlats * (R.WET_MOP_ADOPTION_SHARE + pledgeCount * R.PLEDGE_WEIGHT));

  const dailyGuardPmKg = rwaPledges.guardHeaters ? gates * R.GUARD_HEATER_PM25_KG_NIGHT : 0;
  const dailyMopPmKg = rwaPledges.dampMopping ? householdsWetMop * R.DAMP_MOP_PM_KG_FLAT_DAY : 0;
  const dailyLeafPmKg = rwaPledges.noLeafBurning ? R.NO_LEAF_BURN_PM_KG_DAY * gates : 0;
  const dailyIdlePmKg = rwaPledges.noIdling ? vehiclesShifted * R.NO_IDLING_PM_KG_VEHICLE_DAY : 0;

  const dailyPmSavedKg = +(dailyGuardPmKg + dailyMopPmKg + dailyLeafPmKg + dailyIdlePmKg).toFixed(1);
  const totalPmSavedKgMonth = +(dailyPmSavedKg * R.DAYS_PER_MONTH).toFixed(0);

  return {
    flatCount: safeFlats,
    gates,
    vehiclesShifted,
    householdsWetMop,
    dailyPmSavedKg,
    totalPmSavedKgMonth,
    co2SavedKgMonth: computeMonthlyCo2Saved(vehiclesShifted, gates, rwaPledges),
    winterPmSavedKg: +(dailyPmSavedKg * SCIENTIFIC_CONSTANTS.WINTER_SMOG_DAYS).toFixed(0),
    costPerFlatHeater: Math.max(1, Math.round((gates * R.GUARD_HEATER_UNIT_COST_INR) / safeFlats))
  };
}

/**
 * Generate ready-to-forward WhatsApp broadcast messages for RWA residents, schools, and family groups.
 *
 * @param params - City, telemetry, household/RWA metrics, airing window, and society name.
 * @returns Three formatted WhatsApp circular messages for RWA, school, and family groups.
 */
export function buildWhatsAppBroadcasts({
  city,
  airData,
  metrics,
  rwaMetrics,
  safestWindow,
  societyName
}: WhatsAppBroadcastParams): readonly WhatsAppBroadcastItem[] {
  const safeSociety = sanitizeText(societyName, MAX_SOCIETY_NAME_LENGTH) || DEFAULT_SOCIETY_FALLBACK;
  const safeCity = sanitizeText(city.name, MAX_CITY_NAME_LEN) || "Your City";

  return [
    {
      id: "rwa_circular",
      audience: "RWA Management & Residents",
      message: `🌿 *${safeSociety} Clean Air Advisory (${safeCity}: AQI ${airData.aqi})*\n\nNeighbors, please adopt 4 zero-emission steps this week:\n1️⃣ Switch dry corridor brooming to *damp mopping (Geela Pocha)*\n2️⃣ Contribute *₹${rwaMetrics.costPerFlatHeater}/flat* to equip ${rwaMetrics.gates} guard booth(s) with electric heaters (stopping ~2.4 kg woodsmoke PM2.5/gate/night)\n3️⃣ Enforce *Zero Engine Idling* at pick-up zones\n4️⃣ Compost dry leaves instead of burning.\n\n📊 Collective impact: *${rwaMetrics.totalPmSavedKgMonth} kg PM2.5* & *${rwaMetrics.co2SavedKgMonth} kg CO₂/mo prevented!*`
    },
    {
      id: "school_parent",
      audience: "School Bus & Parent Group",
      message: `🎒 *Morning Smog Alert — ${safeCity} (${airData.aqi} AQI ≈ ${metrics.outdoorCigarettes} cig eq/day)*\n\nChildren inhale 50% more air/kg than adults. Quick steps for today:\n✅ Tight-seal N95 on bus/auto wait\n✅ Request indoor school assembly during GRAP Stage III/IV\n✅ Safest ventilation window today: *${safestWindow}*`
    },
    {
      id: "family_indoor",
      audience: "Family & Senior Care",
      message: `🏠 *Home Clean Air Plan — Protected Indoor AQI: ~${metrics.protectedIndoorAQI}*\n\n• Keep doors sealed until *${safestWindow}*\n• Pre-draft kitchen chimney 5 min early + cover tadka lids\n• Skip indoor incense/agarbatti tonight (use LED/ghee diya)\n• Target bedroom HEPA / ₹1,800 DIY fan filter on High\n\n💚 Cuts household lung PM2.5 load by *${metrics.exposureDropPct}%* (${metrics.familyPm25AvoidedMgDay} mg/day avoided)!`
    }
  ];
}
