import { AUTH_ERROR_MESSAGES } from '@/features/auth/messages';
import type { ErrorMessages } from '@/features/errors/messages';
import { PAYOUT_ERROR_MESSAGES } from '@/features/vehicles/messages';

export const ACCOUNT_ERROR_MESSAGES: ErrorMessages = {
  ...AUTH_ERROR_MESSAGES,
  ...PAYOUT_ERROR_MESSAGES,
  WRONG_PIN: "Ce n'est pas votre code actuel. Réessayez.",
  PAYOUT_ACCOUNT_EXISTS: 'Ce numéro est déjà dans vos numéros.',
  PAYOUT_ACCOUNT_IN_USE:
    "Une voiture reçoit son argent sur ce numéro. Changez d'abord le numéro de la voiture.",
  ONGOING_RENTALS:
    'Vous avez une location en cours. Terminez-la ou annulez-la avant de supprimer votre compte.',
};
