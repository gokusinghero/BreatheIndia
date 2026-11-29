/**
 * Low-level Gemini Generative Language API transport with header authentication,
 * rate limiting, prompt-injection delimiters, and response sanitization.
 */

import { fetchWithTimeout, isJsonResponse } from "../utils/http";
import { RateLimiter, isValidApiKeyFormat, sanitizeErrorMessage } from "../utils/security";
import {
  GEMINI_TIMEOUT_MS,
  buildGeminiPayload,
  parseGeminiCandidateText,
  type GeminiCallOptions,
  type GeminiCallResult
} from "./geminiPayload";

export {
  DEFAULT_CO_PILOT_INSTRUCTION,
  GEMINI_TIMEOUT_MS,
  MAX_CHAT_INPUT_LENGTH,
  MAX_OUTPUT_TOKENS,
  UNTRUSTED_DATA_BOUNDARY_RULE,
  type GeminiCallOptions,
  type GeminiCallResult
} from "./geminiPayload";

const HTTP_BAD_REQUEST = 400;
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_BAD_GATEWAY = 502;
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"] as const;

/** Shared sliding-window rate limiter protecting Gemini API calls. */
export const aiRateLimiter = new RateLimiter({ maxRequests: 10, windowMs: 60000, cooldownMs: 1500 });

const ABORTED_RESULT: GeminiCallResult = { text: null, model: null, errorStatus: null, rateLimited: false, aborted: true };

/**
 * Call Gemini models with `x-goog-api-key` header auth, timeout, and strict prompt boundaries.
 *
 * @param apiKey - User-supplied session-only Gemini API key.
 * @param contextSummary - Sanitized telemetry and household context summary.
 * @param recentHistory - Bounded recent conversation history text.
 * @param userQuery - Current user question or structured generation prompt.
 * @param options - Optional abort signal, rate limiter, and system instruction overrides.
 * @returns Normalized Gemini response or failure/rate-limit metadata.
 */
export async function callGeminiModels(
  apiKey: string,
  contextSummary: string,
  recentHistory: string,
  userQuery: string,
  options: GeminiCallOptions = {}
): Promise<GeminiCallResult> {
  const externalSignal = options.signal;
  if (externalSignal?.aborted) return ABORTED_RESULT;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return { text: null, model: null, errorStatus: null, rateLimited: false };
  if (!isValidApiKeyFormat(trimmedKey)) return { text: null, model: null, errorStatus: HTTP_BAD_REQUEST, rateLimited: false };

  const gate = (options.rateLimiter ?? aiRateLimiter).tryAcquire();
  if (!gate.allowed) {
    return { text: null, model: null, errorStatus: HTTP_TOO_MANY_REQUESTS, rateLimited: true, retryAfterMs: gate.retryAfterMs };
  }

  const body = buildGeminiPayload(contextSummary, recentHistory, userQuery, options);
  let lastErrorStatus: number | null = null;
  for (const modelName of GEMINI_MODELS) {
    if (externalSignal?.aborted) return ABORTED_RESULT;
    try {
      const url = new URL(`${encodeURIComponent(modelName)}:generateContent`, GEMINI_API_BASE).toString();
      const res = await fetchWithTimeout(
        url,
        { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": trimmedKey }, signal: externalSignal, body },
        GEMINI_TIMEOUT_MS
      );
      if (!res.ok) { lastErrorStatus = res.status; continue; }
      if (!isJsonResponse(res)) { lastErrorStatus = HTTP_BAD_GATEWAY; continue; }
      const text = parseGeminiCandidateText(await res.json());
      if (text) return { text, model: modelName, errorStatus: null, rateLimited: false };
    } catch (err) {
      if (externalSignal?.aborted || (err instanceof Error && err.name === "AbortError")) return ABORTED_RESULT;
      if (import.meta.env.DEV) console.warn(`[geminiClient] ${modelName} request failed:`, sanitizeErrorMessage(err));
    }
  }
  return { text: null, model: null, errorStatus: lastErrorStatus, rateLimited: false };
}
