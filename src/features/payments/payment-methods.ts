import type { CreatePaymentAttemptDtoPaymentMethod } from '@/api/generated/model';

export const PAYMENT_METHODS: readonly {
  value: CreatePaymentAttemptDtoPaymentMethod;
  label: string;
}[] = [
  { value: 'wave', label: 'Wave' },
  { value: 'orange', label: 'Orange Money' },
  { value: 'mtn', label: 'MTN Mobile Money' },
  { value: 'moov', label: 'Moov Money' },
  { value: 'djamo', label: 'Djamo' },
];
