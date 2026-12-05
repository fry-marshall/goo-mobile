// The app matches on `code`, never on `message`: the API sends its ErrorMessages key
// (WRONG_PIN, DAY_RENTED…); the app sets NETWORK_ERROR, TIMEOUT, or UNKNOWN_ERROR when
// an error body carries no code.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const NETWORK_ERROR = 'NETWORK_ERROR';
export const TIMEOUT = 'TIMEOUT';
export const UNKNOWN_ERROR = 'UNKNOWN_ERROR';

export const REQUEST_TIMEOUT_MS = 15_000;

// Read by Orval: the error type of every generated hook.
export type ErrorType<_Error> = ApiError;
export type BodyType<Body> = Body;

type TokenProvider = () => Promise<string | null> | string | null;
type UnauthorizedHandler = (error: ApiError) => void;

let getToken: TokenProvider = () => null;
let onUnauthorized: UnauthorizedHandler = () => {};

export function configureFetcher(options: {
  getToken?: TokenProvider;
  onUnauthorized?: UnauthorizedHandler;
}): void {
  if (options.getToken) getToken = options.getToken;
  if (options.onUnauthorized) onUnauthorized = options.onUnauthorized;
}

export function apiBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) throw new Error('EXPO_PUBLIC_API_URL is not set');
  return url.replace(/\/+$/, '');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function readBody(response: Response): Promise<unknown> {
  const type = response.headers.get('Content-Type') ?? '';
  if (type.includes('application/pdf')) return response.blob();
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

// Errors are {is_error, statusCode, message, code}; message is a list for validation errors.
function toApiError(status: number, body: unknown): ApiError {
  if (!isRecord(body)) return new ApiError(status, '', UNKNOWN_ERROR);
  const { message, code } = body;
  const text = Array.isArray(message)
    ? message.filter((part) => typeof part === 'string').join('\n')
    : typeof message === 'string'
      ? message
      : '';
  return new ApiError(status, text, typeof code === 'string' && code ? code : UNKNOWN_ERROR);
}

// Successes are {is_error, data, statusCode}: the generated client only sees `data`.
function unwrap(body: unknown): unknown {
  if (isRecord(body) && 'is_error' in body && 'data' in body) return body.data;
  return body;
}

// Dev builds only: every failed call is printed in the Metro terminal.
function logFailure(method: string, url: string, detail: string): void {
  if (__DEV__) console.warn(`[API] ${method} ${url} -> ${detail}`);
}

// Orval mutator: every generated call goes through here.
export async function customFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  options.signal?.addEventListener('abort', () => controller.abort());

  const headers = new Headers(options.headers);
  const token = await getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  try {
    let response: Response;
    try {
      response = await fetch(`${apiBaseUrl()}${url}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
    } catch (error) {
      logFailure(options.method ?? 'GET', url, `network: ${String(error)}`);
      if (controller.signal.aborted && !options.signal?.aborted) {
        throw new ApiError(0, '', TIMEOUT);
      }
      if (options.signal?.aborted) throw error;
      throw new ApiError(0, '', NETWORK_ERROR);
    }

    const body = await readBody(response);
    if (!response.ok || (isRecord(body) && body.is_error === true)) {
      const error = toApiError(response.status, body);
      logFailure(
        options.method ?? 'GET',
        url,
        `${response.status} ${error.code}${error.message ? ` "${error.message}"` : ''}`,
      );
      if (response.status === 401) onUnauthorized(error);
      throw error;
    }
    return unwrap(body) as T;
  } finally {
    clearTimeout(timeout);
  }
}
