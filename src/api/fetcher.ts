export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const REQUEST_TIMEOUT_MS = 15_000;

type TokenProvider = () => Promise<string | null> | string | null;
type UnauthorizedHandler = () => void;

let getToken: TokenProvider = () => null;
let onUnauthorized: UnauthorizedHandler = () => {};

export function configureFetcher(options: {
  getToken?: TokenProvider;
  onUnauthorized?: UnauthorizedHandler;
}): void {
  if (options.getToken) getToken = options.getToken;
  if (options.onUnauthorized) onUnauthorized = options.onUnauthorized;
}

function baseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_URL;
  if (!url) throw new Error('EXPO_PUBLIC_API_URL is not set');
  return url.replace(/\/+$/, '');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function toApiError(status: number, body: unknown): ApiError {
  const code = isRecord(body) && typeof body.code === 'string' ? body.code : `HTTP_${status}`;
  const message = isRecord(body) && typeof body.message === 'string' ? body.message : '';
  return new ApiError(status, code, message);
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
      response = await fetch(`${baseUrl()}${url}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
    } catch (error) {
      if (controller.signal.aborted && !options.signal?.aborted) {
        throw new ApiError(0, 'TIMEOUT', '');
      }
      if (options.signal?.aborted) throw error;
      throw new ApiError(0, 'NETWORK_ERROR', '');
    }

    const body = await readBody(response);
    if (!response.ok) {
      if (response.status === 401) onUnauthorized();
      throw toApiError(response.status, body);
    }
    return { data: body, status: response.status, headers: response.headers } as T;
  } finally {
    clearTimeout(timeout);
  }
}
