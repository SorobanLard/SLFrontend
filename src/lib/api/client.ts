// lib/api/client.ts
import axios, { AxiosError } from 'axios';

/** Default timeout applied to every API request. */
export const API_TIMEOUT_MS = 20_000;

/** Fired on `window` when the API is unreachable; detail is `true` (down) or `false` (recovered). */
export const API_AVAILABILITY_EVENT = 'sorobanlard:api-availability';

function emitAvailability(available: boolean) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(API_AVAILABILITY_EVENT, { detail: !available }));
  }
}

// ─── Stale request cancellation ──────────────────────────────────────────
let navigationController = typeof AbortController !== 'undefined' ? new AbortController() : null;

/** Aborts in-flight requests started before a navigation. Call on route change. */
export function abortStaleRequests() {
  navigationController?.abort();
  navigationController = new AbortController();
}

/** Returns an actionable, user-facing message for an API error. */
export function getApiErrorMessage(err: unknown): string {
  if (axios.isCancel(err)) return 'Request cancelled.';
  if (!axios.isAxiosError(err)) return 'Something went wrong. Please try again.';
  if (err.code === 'ECONNABORTED') return 'The request timed out. Check your connection and try again.';
  if (!err.response) return 'Cannot reach SorobanLard. Check your connection and try again.';
  const status = err.response.status;
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (status === 403) return 'You do not have permission to do this.';
  if (status === 404) return 'We could not find what you were looking for.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status >= 500) return 'SorobanLard is having trouble right now. Please try again shortly.';
  return 'Something went wrong. Please try again.';
}

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: API_TIMEOUT_MS,
});

// ─── Request interceptor: attach auth token ───────────────────────────────
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('sorobanlard_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  if (!config.signal && navigationController) config.signal = navigationController.signal;
  return config;
});

// ─── Retry configuration ─────────────────────────────────────────────────
const MAX_RETRIES = 3;

/** Status codes that are safe to retry. */
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

/** Only idempotent methods are retried, so writes are never duplicated. */
const IDEMPOTENT_METHODS = new Set(['get', 'head', 'options']);

/** Status codes we must never retry (client errors). */
const NO_RETRY_STATUSES = new Set([400, 401, 403, 404]);

function isRetryable(err: AxiosError): boolean {
  if (axios.isCancel(err)) return false;
  if (!IDEMPOTENT_METHODS.has((err.config?.method ?? 'get').toLowerCase())) return false;
  // Network timeout (no response at all)
  if (!err.response) return true;

  const status = err.response.status;
  if (NO_RETRY_STATUSES.has(status)) return false;
  return RETRYABLE_STATUSES.has(status);
}

/** Exponential back-off: 1 s, 2 s, 4 s … */
function backoffMs(attempt: number): number {
  return 1000 * Math.pow(2, attempt - 1);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Response interceptor: retry + 401 redirect ──────────────────────────
apiClient.interceptors.response.use(
  (res) => {
    emitAvailability(true);
    return res;
  },
  async (err: AxiosError) => {
    const config = err.config as (typeof err.config & { _retryCount?: number }) | undefined;

    if (config && isRetryable(err)) {
      config._retryCount = (config._retryCount ?? 0) + 1;

      if (config._retryCount <= MAX_RETRIES) {
        // Tag the retry count on the request header for debugging.
        config.headers = config.headers ?? {};
        config.headers['X-Retry-Count'] = String(config._retryCount);

        await sleep(backoffMs(config._retryCount));
        return apiClient(config);
      }
    }

    if (!axios.isCancel(err)) {
      const status = err.response?.status;
      emitAvailability(!(err.response === undefined || status === 502 || status === 503 || status === 504));
    }

    // Redirect to login on 401 (only after retries are exhausted / not retryable)
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('sorobanlard_token');
      window.location.href = '/login';
    }

    return Promise.reject(err);
  },
);
