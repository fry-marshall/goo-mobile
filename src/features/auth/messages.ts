import type { ErrorMessages } from '@/features/errors/messages';

const TOO_MANY = "Trop d'essais, réessayez dans quelques minutes";

export const EASY_PIN_MESSAGE = 'Ce code est trop facile. Choisissez-en un autre.';
export const DIFFERENT_PINS_MESSAGE = 'Les deux codes ne sont pas pareils. Recommencez.';

export const AUTH_ERROR_MESSAGES: ErrorMessages = {
  WRONG_PIN: "Ce n'est pas le bon code",
  TOO_MANY_ATTEMPTS: TOO_MANY,
  TOO_MANY_REQUESTS: TOO_MANY,
  INVALID_CODE: "Ce n'est pas le bon code. Vérifiez le SMS.",
  CODE_EXPIRED: "Ce code n'est plus valable. Demandez-en un nouveau.",
  INVALID_OTP_TOKEN: "Le code reçu par SMS n'est plus valable. Recommencez.",
  INVALID_PHONE: "Ce numéro n'est pas valable. Vérifiez-le.",
  ACCOUNT_SUSPENDED: 'Votre compte est suspendu. Écrivez à GoO sur WhatsApp.',
  PIN_TOO_SIMPLE: EASY_PIN_MESSAGE,
  PHONE_ALREADY_EXISTS: 'Ce numéro a déjà un compte. Connectez-vous avec votre code secret.',
  INVALID_REFRESH_TOKEN: 'Entrez votre code secret pour ouvrir GoO.',
};
