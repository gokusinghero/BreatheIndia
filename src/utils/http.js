/**
 * Shared HTTP utilities with AbortController timeout and JSON content-type checks.
 * @module utils/http
 */

/** Default network request timeout in milliseconds. */
export const DEFAULT_TIMEOUT_MS = 10000;

/**
 * Check whether a Fetch API Response has a JSON (or omitted) Content-Type header.
 * @param {Response} res
 * @returns {boolean}
 */
export function isJsonResponse(res) {
  const contentType = res.headers?.get?.("content-type");
  return !contentType || contentType.toLowerCase().includes("application/json");
}

/**
 * Execute `fetch` with a timeout and optional external AbortSignal forwarding.
 * @param {string} url
 * @param {RequestInit} [options={}]
 * @param {number} [timeoutMs=DEFAULT_TIMEOUT_MS]
 * @returns {Promise<Response>}
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const externalSignal = options.signal;
  const onExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
