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
  it('calls the API base URL with the session token and unwraps data', async () => {
    configureFetcher({ getToken: () => 'token-1' });
    fetchMock.mockResolvedValue(
      jsonResponse(200, { is_error: false, statusCode: 200, data: { id: 'car-1' } }),
    );

    const result = await customFetch<{ id: string }>('/vehicles/car-1', { method: 'GET' });

    expect(result).toEqual({ id: 'car-1' });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://api.test/vehicles/car-1');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer token-1');
  });

  it('turns an error envelope into an ApiError carrying the API code', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, {
        is_error: true,
        statusCode: 409,
        code: 'DAY_RENTED',
        message: 'rented',
      }),
    );

    const error = await customFetch('/days', { method: 'PUT' }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'DAY_RENTED', message: 'rented' });
  });

  it('uses UNKNOWN_ERROR when an error body has no code', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(500, { is_error: true, statusCode: 500, message: 'Internal server error' }),
    );

    await expect(customFetch('/rentals', { method: 'POST' })).rejects.toMatchObject({
      status: 500,
      code: 'UNKNOWN_ERROR',
    });
  });

  it('joins validation messages', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        is_error: true,
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: ['phone is invalid', 'x'],
      }),
    );

    await expect(customFetch('/auth/otp', { method: 'POST' })).rejects.toMatchObject({
      status: 400,
      message: 'phone is invalid\nx',
    });
  });

  it('calls the unauthorized handler on a 401', async () => {
    const onUnauthorized = jest.fn();
    configureFetcher({ onUnauthorized });
    fetchMock.mockResolvedValue(
      jsonResponse(401, { is_error: true, statusCode: 401, message: 'Unauthorized' }),
    );

    await expect(customFetch('/users/me')).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('reports a network failure as an ApiError', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await expect(customFetch('/users/me')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });
  });
});
