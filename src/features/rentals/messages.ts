import type { ErrorMessages } from '@/features/errors/messages';

export const RENTAL_ERROR_MESSAGES: ErrorMessages = {
  ALREADY_REQUESTED: 'Ces jours sont déjà demandés.',
};

// Shown when Jeko says the payment failed or was cancelled: the rental stays to pay.
export const PAYMENT_NOT_DONE_MESSAGE =
  "Le paiement n'est pas passé. Rien n'a été pris sur votre compte.";
