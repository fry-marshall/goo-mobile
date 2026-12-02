// The main steps of the app, as Analytics events, from the API calls that succeed.
// Key: the mutation key of the generated client (src/api/generated).
const EVENTS: Readonly<Record<string, string>> = {
  authSignup: 'sign_up',
  authSignin: 'login',
  rentalsCreate: 'rental_request_sent',
  rentalsValidateCode: 'rental_code_validated',
  paymentsStartPaymentAttempt: 'payment_started',
  vehiclesCreate: 'vehicle_created',
  usersCreatePayoutAccount: 'payout_number_added',
  usersDeleteMe: 'account_deleted',
};

function statusOf(variables: unknown): string | null {
  if (typeof variables !== 'object' || variables === null || !('data' in variables)) return null;
  const { data } = variables as { data: unknown };
  if (typeof data !== 'object' || data === null || !('status' in data)) return null;
  const { status } = data as { status: unknown };
  return typeof status === 'string' ? status.toLowerCase().replace(/[^a-z_]/g, '_') : null;
}

/** "rental_accepted" for an owner who accepts, "rental_request_sent" for a new request… */
export function mutationEvent(
  key: readonly unknown[] | undefined,
  variables: unknown,
): string | null {
  const name = typeof key?.[0] === 'string' ? key[0] : null;
  if (!name) return null;
  if (name === 'rentalsUpdateStatus') {
    const status = statusOf(variables);
    return status ? `rental_${status}` : null;
  }
  return EVENTS[name] ?? null;
}
