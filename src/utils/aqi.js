/**
 * US-EPA AQI categorization, GRAP stage mapping, and protective advice helper.
 * @module utils/aqi
 */

const AQI_BANDS = [
  {
    max: 50,
    status: "Good",
    label: "Saaf (Good)",
    badgeColor: "bg-emerald-500",
    glowColor: "rgba(16, 185, 129, 0.4)",
    ringTextClass: "text-emerald-400",
    badgeBorderClass: "border-emerald-500/40 text-emerald-300",
    verdictPillClass: "text-emerald-300 bg-emerald-950/60 border-emerald-500/40",
    grap: "Standard Safe",
    summary: "Air quality is pristine and poses virtually no health risk.",
    walkVerdict: "Safe",
    walk: "Safe for all outdoor workouts & runs",
    schoolVerdict: "Safe",
    school: "Normal outdoor playtime allowed",
    windowsVerdict: "Open All Day",
    windows: "Safe to keep windows open throughout the day",
    purifierSpeed: "Eco Mode",
    mask: "No mask required"
  },
  {
    max: 100,
    status: "Moderate",
    label: "Theek (Moderate)",
    badgeColor: "bg-amber-950/60",
    glowColor: "rgba(245, 158, 11, 0.4)",
    ringTextClass: "text-amber-400",
    badgeBorderClass: "border-amber-500/40 text-amber-300",
    verdictPillClass: "text-amber-300 bg-amber-950/60 border-amber-500/40",
    grap: "Advisory Level",
    summary: "Acceptable quality; sensitive individuals may experience mild throat tickle.",
    walkVerdict: "Caution",
    walk: "Safe for general public; asthmatics take caution",
    schoolVerdict: "Normal",
    school: "Regular school sports acceptable",
    windowsVerdict: "Midday Window",
    windows: "Best to ventilate between 12 PM - 3 PM",
    purifierSpeed: "Low / Auto",
    mask: "Optional for sensitive groups"
  },
  {
    max: 200,
    status: "Poor",
    label: "Kharab (Poor)",
    badgeColor: "bg-orange-950/60",
    glowColor: "rgba(249, 115, 22, 0.4)",
    ringTextClass: "text-orange-400",
    badgeBorderClass: "border-orange-500/40 text-orange-300",
    verdictPillClass: "text-orange-300 bg-orange-950/60 border-orange-500/40",
    grap: "GRAP Stage I",
    summary: "Breathing discomfort to people with lung/heart conditions and children.",
    walkVerdict: "Restricted",
    walk: "Avoid intense outdoor jogging or cycling",
    schoolVerdict: "Restricted",
    school: "Curtail prolonged outdoor assemblies",
    windowsVerdict: "12 PM - 3 PM",
    windows: "Open only during peak sunlight (12 PM - 3 PM)",
    purifierSpeed: "Medium",
    mask: "N95 recommended for commute"
  },
  {
    max: 300,
    status: "Very Poor",
    label: "Bahut Kharab (Very Poor)",
    badgeColor: "bg-red-950/60",
    glowColor: "rgba(239, 68, 68, 0.4)",
    ringTextClass: "text-red-400",
    badgeBorderClass: "border-red-500/40 text-red-300",
    verdictPillClass: "text-red-300 bg-red-950/60 border-red-500/40",
    grap: "GRAP Stage II",
    summary: "Respiratory illness on prolonged exposure. Significant cardiovascular load.",
    walkVerdict: "Avoid",
    walk: "Strictly avoid morning garden runs",
    schoolVerdict: "N95 Mandatory",
    school: "Ensure tight-fit N95 for bus transit",
    windowsVerdict: "Keep Sealed",
    windows: "Keep doors shut; ground inversion trapped",
    purifierSpeed: "High Speed",
    mask: "N95 / FFP2 mandatory"
  },
  {
    max: Infinity,
    status: "Severe / Hazardous",
    label: "Khatarnak (Hazardous)",
    badgeColor: "bg-rose-500",
    glowColor: "rgba(168, 85, 247, 0.5)",
    ringTextClass: "text-rose-300",
    badgeBorderClass: "border-rose-500/40 text-rose-300",
    verdictPillClass: "text-rose-200 bg-rose-950/70 border-rose-500/40",
    grap: "GRAP Stage IV Emergency",
    summary: "Health emergency. High toxic micro-particle density; immediate lung irritation.",
    walkVerdict: "Strictly Avoid",
    walk: "Do not exercise outside; walk in indoor hallways",
    schoolVerdict: "Stay Indoors",
    school: "Recommend school online classes; seal bus windows",
    windowsVerdict: "Tightly Sealed",
    windows: "Seal gaps with foam tape; do not open",
    purifierSpeed: "Turbo / Max",
    mask: "Certified tight-seal N95/FFP3"
  }
];

/**
 * Compute AQI severity category, styling tokens, and protective verdicts.
 * @param {number} rawAqi
 * @returns {object}
 */
export function getAQICategory(rawAqi) {
  const aqi = Number.isFinite(Number(rawAqi)) ? Math.max(0, Number(rawAqi)) : 0;
  return AQI_BANDS.find((band) => aqi <= band.max);
}
