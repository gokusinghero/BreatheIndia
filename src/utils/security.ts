/**
 * Input sanitization, coordinate bounds validation, prototype-pollution guards,
 * sliding-window rate limiting, AI output scrubbing, and secret redaction.
 */

import {
  ANGLE_BRACKETS_RE,
  FORBIDDEN_KEYS,
  SECRET_KEY_NAME_RE,
  SECRET_VALUE_PATTERNS,
  SECURITY_BOUNDS,
  VISIBLE_ASCII_KEY_RE
} from "./securityPatterns";

export { sanitizeAiOutput, sanitizeErrorMessage } from "./errorSanitizer";
export { RateLimiter, type RateLimitDecision, type RateLimiterOptions } from "./rateLimiter";

function stripControlChars(input: string): string {
  let out = "";
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    out += code <= SECURITY_BOUNDS.ASCII_CONTROL_MAX || code === SECURITY_BOUNDS.ASCII_DEL ? " " : (input[i] ?? "");
  }
  return out;
}

/** Result returned by geographic coordinate validation. */
export interface CoordinateValidationResult {
  /** True when both latitude and longitude are finite and within Earth bounds. */
  readonly valid: boolean;
  /** Parsed numeric latitude or `null` when invalid. */
  readonly lat: number | null;
  /** Parsed numeric longitude or `null` when invalid. */
  readonly lon: number | null;
}

/**
 * Strip control characters and angle brackets without trimming so live typing preserves spaces.
 *
 * @param input - Untrusted user input value.
 * @param maxLength - Maximum retained character length.
 * @returns Sanitized live input string.
 */
export function sanitizeLiveInput(input: unknown, maxLength = 80): string {
  if (typeof input !== "string") return "";
  return stripControlChars(input).replace(ANGLE_BRACKETS_RE, "").slice(0, maxLength);
}

/**
 * Strip control characters and angle brackets, collapse whitespace, trim, and clamp length.
 *
 * @param input - Untrusted text value.
 * @param maxLength - Maximum retained character length.
 * @returns Normalized, sanitized string.
 */
export function sanitizeText(input: unknown, maxLength = 80): string {
  if (typeof input !== "string") return "";
  return stripControlChars(input).replace(ANGLE_BRACKETS_RE, "").replace(/\s+/g, " ").trim().slice(0, maxLength);
}

/**
 * Check whether an arbitrary string matches a sensitive credential/token pattern.
 *
 * @param raw - Serialized payload or text string to inspect.
 * @returns True if a credential pattern is detected.
 */
export function containsSecretPattern(raw: string): boolean {
  return SECRET_VALUE_PATTERNS.some((pattern) => pattern.test(raw));
}

/**
 * Check whether a storage or object key name suggests credential or secret material.
 *
 * @param key - Object property or localStorage key name.
 * @returns True if the key name matches sensitive credential patterns.
 */
export function isSensitiveKeyName(key: string): boolean {
  return SECRET_KEY_NAME_RE.test(key);
}

/**
 * Validate latitude `[-90, 90]` and longitude `[-180, 180]`.
 *
 * @param lat - Candidate latitude value.
 * @param lon - Candidate longitude value.
 * @returns Validation status and parsed numeric coordinates.
 */
export function validateCoordinates(lat: unknown, lon: unknown): CoordinateValidationResult {
  if (lat === null || lat === undefined || lon === null || lon === undefined || lat === "" || lon === "") {
    return { valid: false, lat: null, lon: null };
  }
  const numLat = Number(lat);
  const numLon = Number(lon);
  const valid =
    Number.isFinite(numLat) &&
    Number.isFinite(numLon) &&
    numLat >= SECURITY_BOUNDS.MIN_LAT &&
    numLat <= SECURITY_BOUNDS.MAX_LAT &&
    numLon >= SECURITY_BOUNDS.MIN_LON &&
    numLon <= SECURITY_BOUNDS.MAX_LON;
  return valid ? { valid: true, lat: numLat, lon: numLon } : { valid: false, lat: null, lon: null };
}

/**
 * Validate optional Gemini API key format to prevent HTTP header injection.
 *
 * @param key - Candidate Gemini API key string.
 * @returns True when the key consists of bounded visible printable ASCII characters.
 */
export function isValidApiKeyFormat(key: unknown): boolean {
  if (typeof key !== "string") return false;
  const trimmed = key.trim();
  return (
    trimmed.length >= SECURITY_BOUNDS.MIN_API_KEY_LEN &&
    trimmed.length <= SECURITY_BOUNDS.MAX_API_KEY_LEN &&
    VISIBLE_ASCII_KEY_RE.test(trimmed)
  );
}

/**
 * Recursively strip prototype-pollution keys (`__proto__`, `constructor`, `prototype`).
 *
 * @param value - Parsed JSON or nested object value.
 * @returns Sanitized copy safe from prototype pollution.
 */
export function sanitizeObjectDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeObjectDeep);
  if (value !== null && typeof value === "object") {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (!FORBIDDEN_KEYS.has(k)) clean[k] = sanitizeObjectDeep(v);
    }
    return clean;
  }
  return value;
}
