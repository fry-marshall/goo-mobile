import type { CreateRentalDto, UserMeResponseDto } from '@/api/generated/model';

export type RentalRequestDraft = {
  vehicleId: string;
  startDate: string;
  days: number;
  withDriver: boolean;
  outsideCity: boolean;
};

export type RentalRequestParams = {
  vehicleId: string;
  startDate: string;
  days: string;
  withDriver: string;
  outsideCity: string;
};

export function parseRentalRequest(params: RentalRequestParams): RentalRequestDraft {
  return {
    vehicleId: params.vehicleId,
    startDate: params.startDate,
    days: Number(params.days),
    withDriver: params.withDriver === 'true',
    outsideCity: params.outsideCity === 'true',
  };
}

export function toCreateRentalDto(draft: RentalRequestDraft): CreateRentalDto {
  return {
    vehicle_id: draft.vehicleId,
    start_date: draft.startDate,
    days: draft.days,
    with_driver: draft.withDriver,
    is_outside_city: draft.outsideCity,
  };
}

export type RequestDocument = 'identity' | 'register';

/** The document this user has not sent yet: the trade register for a company (Q16). */
export function missingDocument(user: UserMeResponseDto): RequestDocument | null {
  if (user.role === 'professional') return user.rccm_status === 'missing' ? 'register' : null;
  return user.identity_status === 'missing' ? 'identity' : null;
}
