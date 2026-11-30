import type { RenterPaymentItemDtoStatus } from '@/api/generated/model';

export const PAYMENT_STATUS_LABELS: Record<RenterPaymentItemDtoStatus, string> = {
  pending: 'À payer',
  success: 'Payé',
  failed: 'Échoué',
  cancelled: 'Annulé',
};
