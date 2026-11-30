import type {
  CreatePayoutAccountDtoOperator,
  VehiclesFindAvailableTransmission,
  VehiclesFindAvailableTypesItem,
  VehiclePhotoItemDtoSlot,
  VehicleMyListItemResponseDtoListingState,
} from '@/api/generated/model';

export const VEHICLE_TYPE_LABELS: Record<VehiclesFindAvailableTypesItem, string> = {
  berline: 'Berline',
  suv: 'SUV',
  '4x4': '4x4',
  monospace: 'Monospace',
  van: 'Van',
  pickup: 'Pick-up',
  camion: 'Camion',
};

export const TRANSMISSION_LABELS: Record<VehiclesFindAvailableTransmission, string> = {
  automatic: 'Automatique',
  manual: 'Manuelle',
  semi_automatic: 'Semi-automatique',
};

export const PHOTO_SLOT_LABELS: Record<VehiclePhotoItemDtoSlot, string> = {
  front: 'Devant',
  back: 'Derrière',
  side: 'Côté',
  interior: 'Intérieur',
};

export const LISTING_STATE_LABELS: Record<VehicleMyListItemResponseDtoListingState, string> = {
  online: 'En ligne',
  in_review: 'En vérification',
  paused: 'En pause',
  photos_missing: 'Photos à ajouter',
};

export const PAYOUT_OPERATOR_LABELS: Record<CreatePayoutAccountDtoOperator, string> = {
  wave: 'Wave',
  orange: 'Orange Money',
  mtn: 'MTN MoMo',
  moov: 'Moov Money',
};
