import { usePaymentsGetOwnerPayments } from '@/api/generated/payments/payments';
import type {
  OwnerPaymentItemDto,
  OwnerPaymentItemDtoStatus,
  OwnerPaymentsResponseDto,
} from '@/api/generated/model';

/** An owner payment whose text fields are the strings the API sends. */
export type Earning = Omit<OwnerPaymentItemDto, 'reference' | 'sent_at' | 'destination_number'> & {
  reference: string | null;
  sent_at: string | null;
  destination_number: string | null;
};

export type Earnings = Omit<OwnerPaymentsResponseDto, 'payments'> & { payments: Earning[] };

export const EARNING_STATUS_LABELS: Record<OwnerPaymentItemDtoStatus, string> = {
  pending: 'En attente',
  success: 'Payé',
  failed: 'En attente',
  cancelled: 'Annulé',
};

// openapi.json types reference, sent_at and destination_number as objects while the API sends
// strings (or null): read them as text until the Swagger of goo-api is fixed.
function apiText(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function toEarning(item: OwnerPaymentItemDto): Earning {
  return {
    ...item,
    reference: apiText(item.reference),
    sent_at: apiText(item.sent_at),
    destination_number: apiText(item.destination_number),
  };
}

function toEarnings(data: OwnerPaymentsResponseDto): Earnings {
  return { ...data, payments: data.payments.map(toEarning) };
}

export function useEarnings() {
  return usePaymentsGetOwnerPayments<Earnings>({ query: { select: toEarnings } });
}

/** One earning of the signed-in owner; null when it is not one of theirs. */
export function useEarning(id: string) {
  return usePaymentsGetOwnerPayments<Earning | null>({
    query: {
      select: (data) => {
        const item = data.payments.find((payment) => payment.id === id);
        return item ? toEarning(item) : null;
      },
    },
  });
}
