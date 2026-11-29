/**
 * Shared semantic Tailwind class constants for cards, panels, pills, badges, and buttons.
 */

/** Elevated dark card container used for primary dashboard and tab sections. */
export const UI_SURFACE_CARD = "rounded-3xl bg-surface border border-zinc-800" as const;

/** Recessed canvas-toned inner panel for telemetry readouts and interactive widgets. */
export const UI_CANVAS_PANEL = "rounded-2xl bg-canvas border border-zinc-800" as const;

/** Slightly elevated inner card surface for actionable lists and recommendations. */
export const UI_ELEVATED_CARD = "rounded-2xl bg-elevated border border-zinc-800" as const;

/** Primary teal action button styling with accessible hover and disabled states. */
export const UI_PRIMARY_BUTTON =
  "rounded-xl bg-teal-700 hover:bg-teal-600 text-xs font-bold text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors" as const;

/** Active toggle pill styling for pressed option chips. */
export const UI_PILL_ACTIVE = "bg-teal-700 border-teal-400 text-white" as const;

/** Idle toggle pill styling for unpressed option chips. */
export const UI_PILL_IDLE = "bg-surface border-zinc-700 text-zinc-300" as const;

/** Monospace teal status badge pill styling. */
export const UI_TEAL_BADGE =
  "px-2.5 py-0.5 rounded-full bg-teal-950/70 border border-teal-500/40 text-[11px] font-mono text-teal-200" as const;

/** Monospace amber warning/highlight badge pill styling. */
export const UI_AMBER_BADGE =
  "px-2.5 py-0.5 rounded-full bg-amber-950/70 border border-amber-500/40 text-[11px] font-mono text-amber-200" as const;

/** Standard dark text input styling with high-contrast foreground and placeholder text. */
export const UI_INPUT_FIELD =
  "rounded-xl bg-canvas border border-zinc-700 text-zinc-100 placeholder:text-zinc-400" as const;

/** Shared container frame for GenUI interactive decision widgets. */
export const UI_WIDGET_CONTAINER = "mt-3 p-4 rounded-2xl bg-canvas border border-zinc-700" as const;
