/**
 * Personal/neighborhood eco-swap catalog and re-exported indoor air protection hack specifications.
 */

import type { EcoSwapSpec } from "../types/household";

export { INDOOR_HACKS_DATA } from "./indoorHacks";

/** Actionable low-emission personal and RWA eco-swaps with PM2.5 and CO2 savings metadata. */
export const ECO_SWAPS_DATA: readonly EcoSwapSpec[] = Object.freeze([
  {
    id: "commute_metro",
    category: "Low-Emission Commute",
    title: "Switch to Metro Rail or Shared EV Carpool",
    from: "Solo Petrol 2-Wheeler / Cab in Rush Hour",
    to: "Underground Metro / Shared EV Carpool",
    why: "Open 2-wheeler riders inhale 2–3x more concentrated tailpipe PM2.5 and ultrafine soot directly at exhaust height. Underground metro & shared EVs cut personal dose and remove tailpipe NO₂ from neighborhood streets.",
    pm25DropUg: 28,
    co2SavedKgMonth: 38,
    rupeeDeltaMonth: "+₹650 saved on fuel",
    impactBadge: "-65% Transit Lung Dose • 38 kg CO₂/mo saved",
    cost: "Transit Card"
  },
  {
    id: "cooking_induction",
    category: "Clean Kitchen Protocol",
    title: "Pre-Drafted Exhaust & Covered Tadka",
    from: "Open-Pan High-Heat Mustard Oil Tadka",
    to: "Pre-Drafted Chimney + Lid Tadka / Induction",
    why: "High-heat frying and unvented gas combustion spike kitchen PM2.5 above 400 µg/m³ within 5 minutes. Running exhaust 5 mins early and covering tadka traps aerosolized oil droplets before they spread to bedrooms.",
    pm25DropUg: 22,
    co2SavedKgMonth: 12,
    rupeeDeltaMonth: "₹0 (Habit Change)",
    impactBadge: "-78% Kitchen PM2.5 Spike • Zero Oil Haze",
    cost: "₹0"
  },
  {
    id: "ritual_led",
    category: "Zero-Smoke Rituals",
    title: "Clean Ghee Diya or LED Prayer Light",
    from: "Daily Agarbatti, Dhoop & Paraffin Candles",
    to: "Pure Cow-Ghee Diya / LED Diya / Essential Oil",
    why: "One incense stick indoors releases ~45 mg of PM2.5 plus carcinogenic PAHs in a closed winter room. Switching to a clean-burning ghee wick or ultrasonic diffuser keeps prayer rituals sacred without poisoning indoor air.",
    pm25DropUg: 24,
    co2SavedKgMonth: 5,
    rupeeDeltaMonth: "Neutral (₹49 setup)",
    impactBadge: "-92% Indoor PAHs • -24 µg/m³ PM2.5",
    cost: "₹49"
  },
  {
    id: "guard_heater",
    category: "Community RWA Heating",
    title: "Electric Guard-Cabin Radiant Heater Pool",
    from: "Guard Booth Scrap Wood / Plastic / Coal Sigdi",
    to: "800W Quartz / Halogen Radiant Heater",
    why: "A single smoldering scrap-wood fire at a society gate emits ~2.4 kg of toxic PM2.5 per winter night, drifting straight into 1st–4th floor balconies. Pooling ~₹22/flat at 120 flats eliminates the entire society's worst ground-level plume.",
    pm25DropUg: 32,
    co2SavedKgMonth: 65,
    rupeeDeltaMonth: "~₹22/flat pooled at 120 flats",
    impactBadge: "2.4 kg PM2.5/night stopped per gate",
    cost: "₹899 / unit"
  },
  {
    id: "wet_pocha",
    category: "Zero-Resuspension Cleaning",
    title: "Twice-Daily Microfibre Damp Mopping",
    from: "Dry Grass Brooming (Jhadu) Indoors & Lobbies",
    to: "Hot-Water Microfibre Damp Mop (Geela Pocha)",
    why: "Dry brooms kick settled heavy metals, allergens, and PM2.5 micro-dust back up to 1.2 meters — directly into children's breathing zone. Damp mopping binds particles permanently into wash water.",
    pm25DropUg: 18,
    co2SavedKgMonth: 0,
    rupeeDeltaMonth: "₹0",
    impactBadge: "-38 AQI Indoor Dust • Child Lung Safe",
    cost: "₹0"
  },
  {
    id: "leaf_compost",
    category: "Neighborhood Waste",
    title: "Society Leaf-Compost Pit & Mulching",
    from: "Open Burning of Dry Garden Leaves & Trash",
    to: "Society Leaf-Compost Pit & Mulching",
    why: "Wet winter leaf piles smolder at low temperatures, producing 10x more fine particulate smoke and dioxins than dry combustion. Converting society leaf litter into garden compost eliminates local smoke plumes.",
    pm25DropUg: 16,
    co2SavedKgMonth: 45,
    rupeeDeltaMonth: "Saves ₹1,200/mo manure",
    impactBadge: "Zero Dioxin Smoke • 45 kg CO₂/mo saved",
    cost: "₹0 (RWA Pit)"
  }
]);
