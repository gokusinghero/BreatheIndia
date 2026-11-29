/**
 * AI output HTML/URI scrubbing and credential-redacting error message sanitizers.
 */

import {
  SECRET_REDACTION_RULES,
  SECURITY_BOUNDS,
  SENSITIVE_QUERY_PARAM_RE
} from "./securityPatterns";

/**
 * Treat AI output as untrusted: strip HTML tags and unsafe URI schemes.
 *
 * @param text - Raw AI response text.
 * @returns Plain sanitized text safe for React rendering.
 */
export function sanitizeAiOutput(text: unknown): string {
  if (typeof text !== "string") return "";
  return text.replace(/<[^>]*>/g, "").replace(/(?:javascript|data|vbscript):/gi, "[blocked-uri]:").trim();
}

/**
 * Redact potential API keys, bearer tokens, header credentials, and query parameters from error text.
 *
 * @param err - Caught error object or message value.
 * @returns Truncated, redacted error message string.
 */
export function sanitizeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message || "Unexpected error" : String(err || "Unexpected error");
  let sanitized = raw.replace(SENSITIVE_QUERY_PARAM_RE, "$1[REDACTED]");
  for (const rule of SECRET_REDACTION_RULES) {
    sanitized = sanitized.replace(rule.globalPattern, rule.replacement);
  }
  return sanitized.slice(0, SECURITY_BOUNDS.MAX_ERROR_LEN);
}
