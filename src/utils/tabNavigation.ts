/**
 * Keyboard roving tabindex navigation helpers for application section tabs.
 */

import type { TabId } from "../types/telemetry";

/** Ordered list of primary navigation tab identifiers. */
export const TAB_IDS: readonly TabId[] = Object.freeze([
  "dashboard",
  "routine",
  "indoor",
  "swaps",
  "whatsapp",
  "ai"
]);

/**
 * Compute the next focused tab identifier for WAI-ARIA roving tablist keyboard navigation.
 *
 * @param key - KeyboardEvent `key` string (`ArrowRight`, `ArrowLeft`, `Home`, `End`, etc.).
 * @param currentId - Currently focused tab identifier.
 * @returns Target next `TabId` or `null` when the key does not navigate tabs.
 */
export function getNextTabOnKey(key: string, currentId: TabId): TabId | null {
  const idx = TAB_IDS.indexOf(currentId);
  if (idx === -1) return null;

  if (key === "ArrowRight" || key === "ArrowDown") {
    return TAB_IDS[(idx + 1) % TAB_IDS.length] ?? null;
  }
  if (key === "ArrowLeft" || key === "ArrowUp") {
    return TAB_IDS[(idx - 1 + TAB_IDS.length) % TAB_IDS.length] ?? null;
  }
  if (key === "Home") {
    return TAB_IDS[0] ?? null;
  }
  if (key === "End") {
    return TAB_IDS[TAB_IDS.length - 1] ?? null;
  }
  return null;
}
