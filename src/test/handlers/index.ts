import { authHandlers } from '@/test/handlers/auth';
import { geoHandlers } from '@/test/handlers/geo';
import { paymentsHandlers } from '@/test/handlers/payments';
import { pricingHandlers } from '@/test/handlers/pricing';
import { rentalsHandlers } from '@/test/handlers/rentals';
import { usersHandlers } from '@/test/handlers/users';
import { vehiclesHandlers } from '@/test/handlers/vehicles';

// Default success of every endpoint of the contract; tests override with server.use(...Errors).
export const handlers = [
  ...authHandlers,
  ...usersHandlers,
  ...vehiclesHandlers,
  ...rentalsHandlers,
  ...paymentsHandlers,
  ...geoHandlers,
  ...pricingHandlers,
];
