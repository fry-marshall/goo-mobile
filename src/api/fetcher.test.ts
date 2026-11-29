import { ApiError, configureFetcher, customFetch } from '@/api/fetcher';

const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.test/';
  global.fetch = fetchMock as unknown as typeof fetch;
  fetchMock.mockReset();
});

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('customFetch', () => {
  it('calls the API base URL with the session token', async () => {
    configureFetcher({ getToken: () => 'token-1' });
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 'car-1' }));

    const result = await customFetch<{ data: unknown; status: number }>('/cars/car-1', {
      method: 'GET',
    });

    expect(result.status).toBe(200);
    expect(result.data).toEqual({ id: 'car-1' });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://api.test/cars/car-1');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer token-1');
  });

  it('turns a non-2xx response into an ApiError with the API code', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { code: 'DAY_RENTED', message: 'rented' }));

    await expect(customFetch('/days', { method: 'POST' })).rejects.toEqual(
      new ApiError(409, 'DAY_RENTED', 'rented'),
    );
  });

  it('calls the unauthorized handler on a 401', async () => {
    const onUnauthorized = jest.fn();
    configureFetcher({ onUnauthorized });
    fetchMock.mockResolvedValue(jsonResponse(401, {}));

    await expect(customFetch('/me')).rejects.toMatchObject({ status: 401, code: 'HTTP_401' });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('reports a network failure as an ApiError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await expect(customFetch('/me')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
