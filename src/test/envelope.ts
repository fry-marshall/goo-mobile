import { HttpResponse } from 'msw';

import type { ErrorResponse } from '@/api/generated/model';

export const TEST_API_URL = 'https://api.goo.test';

export function api(path: string): string {
  return `${TEST_API_URL}${path}`;
}

/** Success envelope of the contract: {is_error, data, statusCode}. */
export function ok<T>(data: T, statusCode = 200) {
  return HttpResponse.json({ is_error: false, statusCode, data }, { status: statusCode });
}

// `code` was approved after openapi.json was generated: drop the intersection once
// ErrorResponse declares it.
type ErrorEnvelope = ErrorResponse & { code?: string };

/** Error envelope of the contract: {is_error, statusCode, message, code}. */
export function fail(statusCode: number, message: string, code?: string) {
  const body: ErrorEnvelope = { is_error: true, statusCode, message, code };
  return HttpResponse.json(body, { status: statusCode });
}

export function pdf(name = 'receipt.pdf') {
  return new HttpResponse(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${name}"`,
    },
  });
}
