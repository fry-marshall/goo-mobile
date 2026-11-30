import type { ErrorMessages } from '@/features/errors/messages';

export const VEHICLE_ERROR_MESSAGES: ErrorMessages = {
  NO_OFFER: 'Donnez au moins un prix par jour.',
  OUTSIDE_WITHOUT_CITY_PRICE:
    'Un prix hors de la ville demande aussi un prix dans la ville pour la même formule.',
  IDENTITY_REQUIRED: "Envoyez d'abord votre pièce d'identité.",
  LICENSE_PLATE_IN_USE: 'Cette plaque est déjà utilisée par une autre voiture sur GoO.',
  DAY_RENTED: 'Ce jour est déjà loué : il reste réservé pour votre client.',
};

export const VEHICLE_HAS_UPCOMING_RENTALS = 'VEHICLE_HAS_UPCOMING_RENTALS';

export const PAYOUT_ERROR_MESSAGES: ErrorMessages = {
  PAYOUT_ACCOUNT_EXISTS: 'Ce numéro est déjà dans vos numéros. Choisissez-le dans la liste.',
};
