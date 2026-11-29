/**
 * Frugal indoor air protection hack specifications ordered by deployment priority.
 */

import type { IndoorHackSpec } from "../types/household";

/** Six frugal indoor protection measures ordered by deployment priority. */
export const INDOOR_HACKS_DATA: readonly IndoorHackSpec[] = Object.freeze([
  {
    key: "doorTape",
    title: "1. Seal Door & Balcony Gaps with EVA Foam Tape",
    desc: "Apply ₹99 self-adhesive high-density foam weatherstripping along main doors and sliding balcony frames to stop cold smog drafts.",
    why: "Outdoor smog infiltrates unsealed Indian flats within 45 minutes via stack-effect pressure drafts.",
    aqiDrop: 75,
    pmDrop: 38,
    cost: "₹99",
    badge: "-32% Infiltration"
  },
  {
    key: "wetMop",
    title: "2. Mandate Damp Mopping (Geela Pocha) Twice Daily",
    desc: "Replace dry jhadu sweeping indoors and in society corridors with damp microfibre mopping.",
    why: "Prevents settled toxic PM2.5 from resuspending into chest-height breathing zones.",
    aqiDrop: 38,
    pmDrop: 18,
    cost: "₹0",
    badge: "-38 AQI Dust"
  },
  {
    key: "hepaFilter",
    title: "3. Run HEPA Purifier or ₹1,800 DIY Box-Fan Filter",
    desc: "Seal bedroom doors and run a HEPA H13 unit (or 12-inch exhaust/box fan taped to an H13 filter) to hit 4 Air Changes/Hour.",
    why: "Active mechanical filtration captures 99.95% of 0.3µm fine smog particles trapped indoors.",
    aqiDrop: 115,
    pmDrop: 62,
    cost: "₹1,800 DIY",
    badge: "-55% Indoor PM2.5"
  },
  {
    key: "kitchenExhaust",
    title: "4. Pre-Draft Kitchen Chimney + Covered Tadka",
    desc: "Turn on exhaust fan/chimney 5 minutes BEFORE heating oil and cover tempering pans with a lid.",
    why: "Stops cooking aerosol spikes (which otherwise double indoor PM2.5 during evening hours).",
    aqiDrop: 32,
    pmDrop: 16,
    cost: "₹0",
    badge: "-78% Cooking Spike"
  },
  {
    key: "zeroSmokePrayer",
    title: "5. Smoke-Free Prayer & Entryway Decontamination",
    desc: "Swap agarbatti/dhoop for LED/ghee diyas and leave outdoor shoes & jackets at the foyer.",
    why: "Eliminates indoor PAH combustion and prevents tracked-in road soot from shedding onto sofas and beds.",
    aqiDrop: 34,
    pmDrop: 18,
    cost: "₹49",
    badge: "-92% Indoor PAHs"
  },
  {
    key: "plantCarbon",
    title: "6. Activated Carbon Mesh + Snake/Areca Plant Buffer",
    desc: "Place low-light Snake Plants (night O₂) & Areca Palms near windows plus an inexpensive carbon pre-filter sheet.",
    why: "Helps adsorb trace VOCs and NO₂ gases that basic dust filters miss (complementing, not replacing, HEPA).",
    aqiDrop: 14,
    pmDrop: 7,
    cost: "₹250",
    badge: "NO₂ & VOC Buffer"
  }
]);
