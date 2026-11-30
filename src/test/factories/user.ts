import type {
  AuthTokensResponseDto,
  OtpResponseDto,
  PayoutAccountListItemDto,
  PhoneStatusResponseDto,
  SignupResponseDto,
  UserMeResponseDto,
} from '@/api/generated/model';

export function makeUser(overrides: Partial<UserMeResponseDto> = {}): UserMeResponseDto {
  return {
    id: 'user-awa',
    first_name: 'Awa',
    last_name: 'Koné',
    phone: '+2250707123456',
    picture: null,
    role: 'individual',
    status: 'active',
    identity_document_front: null,
    identity_document_back: null,
    identity_status: 'missing',
    rccm_status: 'missing',
    has_vehicles: false,
    created_at: '2026-11-20T10:00:00.000Z',
    ...overrides,
  };
}

export function makeCompany(overrides: Partial<UserMeResponseDto> = {}): UserMeResponseDto {
  const { first_name: _first, last_name: _last, ...user } = makeUser();
  return {
    ...user,
    id: 'user-company',
    role: 'professional',
    company_name: 'Abidjan Auto',
    ...overrides,
  };
}

export function makeTokens(overrides: Partial<AuthTokensResponseDto> = {}): AuthTokensResponseDto {
  return { access_token: 'access-token', refresh_token: 'refresh-token', ...overrides };
}

export function makeSignup(overrides: Partial<SignupResponseDto> = {}): SignupResponseDto {
  return { ...makeTokens(), user: makeUser(), ...overrides };
}

export function makePhoneStatus(
  overrides: Partial<PhoneStatusResponseDto> = {},
): PhoneStatusResponseDto {
  return { exists: true, display_name: 'Awa', ...overrides };
}

export function makeOtp(overrides: Partial<OtpResponseDto> = {}): OtpResponseDto {
  return { purpose: 'signup', sent_to: '+2250707123456', expires_in: 600, ...overrides };
}

export function makePayoutAccount(
  overrides: Partial<PayoutAccountListItemDto> = {},
): PayoutAccountListItemDto {
  return {
    id: 'payout-wave',
    operator: 'wave',
    phone: '+2250707123456',
    vehicles_count: 1,
    ...overrides,
  };
}
