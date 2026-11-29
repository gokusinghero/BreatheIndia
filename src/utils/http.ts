/**
 * Shared HTTP utilities: HTTPS URL construction with encoded params, content-type
 * verification, AbortController timeout forwarding, and JSON fetch wrapper.
 */

/** Default network request timeout in milliseconds. */
export const DEFAULT_TIMEOUT_MS = 10000;

/**
 * Safely construct an HTTPS URL with typed query parameters (preventing string-interpolation injection
 * and rejecting embedded credentials or non-HTTPS protocols).
 *
 * @param base - Base HTTPS endpoint URL.
 * @param params - Key-value query parameters to encode safely.
 * @returns Serialized HTTPS URL string with encoded query parameters.
 */
export function buildSafeUrl(base: string, params: Record<string, string | number>): string {
  const url = new URL(base);
  if (url.protocol !== "https:") {
    throw new Error("Unsafe URL protocol: only HTTPS endpoints are permitted.");
  }
  if (url.username || url.password) {
    throw new Error("Unsafe URL credentials: embedded username or password is not permitted.");
  }
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

/**
 * Verify whether a Fetch Response declares JSON content.
 *
 * @param res - Fetch response or header-bearing mock object.
 * @returns True when the `content-type` header includes `application/json`.
 */
export function isJsonResponse(res: Pick<Response, "headers"> | null | undefined): boolean {
  const ct = res?.headers?.get?.("content-type") ?? "";
  return ct.toLowerCase().includes("application/json");
}

/**
 * Execute `fetch` with a request timeout and optional external AbortSignal forwarding.
 *
 * @param url - Target HTTPS URL to request.
 * @param options - Optional Fetch request initialization options.
 * @param timeoutMs - Request timeout duration in milliseconds.
 * @returns Resolved Fetch `Response` object.
 */
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const externalSignal = options.signal;

  if (externalSignal?.aborted) {
    controller.abort();
  }

  const onExternalAbort = (): void => {
    controller.abort();
  };
  if (externalSignal) {
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timerId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timerId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

/**
 * Fetch and validate a JSON endpoint with timeout, HTTP status check, and content-type verification.
 *
 * @param url - Target HTTPS JSON endpoint URL.
 * @param options - Optional Fetch request initialization options.
 * @param timeoutMs - Request timeout duration in milliseconds.
 * @param serviceName - Human-readable upstream service label for error messages.
 * @returns Parsed JSON payload typed as `T`.
 */
export async function fetchJson<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
  serviceName = "Remote service"
): Promise<T> {
  const res = await fetchWithTimeout(url, options, timeoutMs);
  if (!res.ok) {
    throw new Error(`${serviceName} returned HTTP ${res.status}`);
  }
  if (!isJsonResponse(res)) {
    throw new Error(`${serviceName} returned non-JSON response`);
  }
  return (await res.json()) as T;
}
