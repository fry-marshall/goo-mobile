import { http } from 'msw';

import { api, fail, ok } from '@/test/envelope';
import { makeOwnerPreview } from '@/test/factories/pricing';

export const pricingHandlers = [
  http.get(api('/pricing/owner-preview'), () => ok(makeOwnerPreview())),
];

export const pricingErrors = {
  ownerPreview: {
    negativePrice: http.get(api('/pricing/owner-preview'), () =>
      fail(400, 'Prices cannot be negative'),
    ),
    unauthorized: http.get(api('/pricing/owner-preview'), () =>
      fail(401, 'Missing or invalid token'),
    ),
    forbidden: http.get(api('/pricing/owner-preview'), () => fail(403, 'Insufficient permissions')),
  },
};
