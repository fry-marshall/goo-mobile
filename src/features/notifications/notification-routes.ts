import type { Href } from 'expo-router';

export type NotificationScreen = 'rental' | 'requests' | 'vehicle';

// data of a push (contract): type, screen, rental_id, vehicle_id.
export type NotificationData = {
  type?: string;
  screen?: NotificationScreen;
  rental_id?: string;
  vehicle_id?: string;
};

// The rental pushes sent to the owner; every other rental push goes to the renter.
const OWNER_RENTAL_TYPES = new Set(['RENTAL_PAID', 'PAYOUT_SENT']);

/** The screen a push opens, or null when it opens none (BADGE_UPDATE, a missing id). */
export function notificationHref(data: NotificationData): Href | null {
  switch (data.screen) {
    case 'rental': {
      if (!data.rental_id) return null;
      const id = encodeURIComponent(data.rental_id);
      const owner = data.type !== undefined && OWNER_RENTAL_TYPES.has(data.type);
      return (owner ? `/owner-rentals/${id}` : `/rentals/${id}`) as Href;
    }
    case 'requests':
      return '/requests';
    case 'vehicle':
      return data.vehicle_id ? (`/vehicles/${encodeURIComponent(data.vehicle_id)}` as Href) : null;
    default:
      return null;
  }
}
