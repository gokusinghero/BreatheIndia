/**
 * LocalStorage persistence helpers with schema validation and credential-blocking guards.
 */

import { STORAGE_PREFIX } from "../constants/scientific";
import { containsSecretPattern, isSensitiveKeyName, sanitizeObjectDeep } from "./security";

/**
 * Recursively check whether an object or array contains any sensitive credential-named keys.
 *
 * @param value - Arbitrary value to inspect recursively.
 * @param seen - Cycle-tracking WeakSet for object references.
 * @returns True if any nested key matches sensitive credential naming patterns.
 */
export function containsSensitiveKey(value: unknown, seen: WeakSet<object> = new WeakSet()): boolean {
  if (Array.isArray(value)) {
    return value.some((item) => containsSensitiveKey(item, seen));
  }
  if (value !== null && typeof value === "object") {
    if (seen.has(value)) return false;
    seen.add(value);
    for (const [k, v] of Object.entries(value)) {
      if (isSensitiveKeyName(k) || containsSensitiveKey(v, seen)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Safely read and schema-validate JSON from localStorage.
 *
 * @param key - LocalStorage key to read.
 * @param fallback - Default value returned when storage is absent or invalid.
 * @param validator - Optional runtime type guard validating parsed JSON.
 * @returns Validated stored value or `fallback`.
 */
export function loadStored<T>(
  key: string,
  fallback: T,
  validator?: (val: unknown) => val is T
): T {
  try {
    if (typeof localStorage === "undefined") return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = sanitizeObjectDeep(JSON.parse(raw));
    if (validator && !validator(parsed)) return fallback;
    if (fallback !== null && typeof fallback === "object" && !Array.isArray(fallback)) {
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return fallback;
      return { ...fallback, ...(parsed as Record<string, unknown>) } as T;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

/**
 * Persist non-sensitive JSON state to localStorage with key and payload credential blocking.
 *
 * @param key - LocalStorage key under which to persist `value`.
 * @param value - JSON-serializable state value.
 * @returns Nothing.
 */
export function saveStored<T>(key: string, value: T): void {
  if (isSensitiveKeyName(key) || containsSensitiveKey(value)) {
    throw new Error("Refusing to store credentials or secret keys in localStorage.");
  }
  const serialized = JSON.stringify(value);
  if (typeof serialized !== "string") return;
  if (containsSecretPattern(serialized)) {
    throw new Error("Refusing to persist credential-like values in localStorage.");
  }
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, serialized);
    }
  } catch {
    // Gracefully ignore storage quota / private-browsing failures
  }
}

/**
 * Clear all persisted keys matching the app namespace prefix.
 *
 * @param prefix - LocalStorage key prefix to match and remove.
 * @returns Count of removed keys.
 */
export function clearAllStored(prefix: string = STORAGE_PREFIX): number {
  try {
    if (typeof localStorage === "undefined") return 0;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k?.startsWith(prefix)) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    return keysToRemove.length;
  } catch {
    return 0;
  }
}
