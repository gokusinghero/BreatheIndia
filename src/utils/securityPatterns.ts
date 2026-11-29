/**
 * Shared credential detection, redaction rules, and sanitization boundary constants.
 */

/** Secret pattern rule pairing a non-global detector with a global redactor. */
export interface SecretRedactionRule {
  /** Non-global regex safe for `.test()` calls without `lastIndex` state mutation. */
  readonly pattern: RegExp;
  /** Global regex used for `.replace()` redaction across entire messages. */
  readonly globalPattern: RegExp;
  /** Replacement string injected when a secret pattern matches. */
  readonly replacement: string;
}

function makeSecretRule(pattern: RegExp, replacement: string): SecretRedactionRule {
  const baseFlags = pattern.flags.replace(/g/g, "");
  return {
    pattern: new RegExp(pattern.source, baseFlags),
    globalPattern: new RegExp(pattern.source, `${baseFlags}g`),
    replacement
  };
}

/** Maximum permitted character length for user-supplied Gemini API keys. */
export const MAX_API_KEY_LEN = 256 as const;

/** Object keys blocked during deep sanitization to prevent prototype pollution. */
export const FORBIDDEN_KEYS: ReadonlySet<string> = new Set(["__proto__", "constructor", "prototype"]);

/** Pattern identifying storage/object key names that may hold sensitive credentials. */
export const SECRET_KEY_NAME_RE = /key|token|secret|password/i;

/** Boundary-safe secret value rules shared by secret detection and error message redaction. */
export const SECRET_REDACTION_RULES: readonly SecretRedactionRule[] = Object.freeze([
  makeSecretRule(/AIza[0-9A-Za-z\-_]{16,}/, "[REDACTED_KEY]"),
  makeSecretRule(/(^|[\s"':=])sk-[0-9A-Za-z\-_]{10,}/, "$1[REDACTED_KEY]"),
  makeSecretRule(/Bearer\s+[0-9A-Za-z\-_.]{8,}/i, "Bearer [REDACTED]"),
  makeSecretRule(/((?:x-goog-api-key|api[_-]?key|authorization)\s*[:=]\s*)(?!Bearer\b)[^\s,&;]+/i, "$1[REDACTED]")
]);

/** Non-global secret patterns derived from shared redaction rules for safe `.test()` matching. */
export const SECRET_VALUE_PATTERNS: readonly RegExp[] = Object.freeze(
  SECRET_REDACTION_RULES.map((rule) => rule.pattern)
);

/** Query-parameter pattern matching credential fields in URL error messages. */
export const SENSITIVE_QUERY_PARAM_RE =
  /([?&](?:x-goog-api-key|api_key|apikey|key|token|secret|password|access_token)=)[^&\s]+/gi;

/** Regex stripping HTML angle brackets from user inputs. */
export const ANGLE_BRACKETS_RE = /[<>]/g;

/** Regex enforcing visible printable ASCII for API key format validation. */
export const VISIBLE_ASCII_KEY_RE = /^[\x21-\x7E]+$/;

/** Numeric validation and truncation bounds shared across security helpers. */
export const SECURITY_BOUNDS = Object.freeze({
  ASCII_CONTROL_MAX: 0x1f,
  ASCII_DEL: 0x7f,
  MIN_LAT: -90,
  MAX_LAT: 90,
  MIN_LON: -180,
  MAX_LON: 180,
  MIN_API_KEY_LEN: 10,
  MAX_API_KEY_LEN,
  MAX_ERROR_LEN: 180
});
