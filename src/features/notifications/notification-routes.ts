import type { Href } from 'expo-router';

import { notImplemented } from '@/lib/not-implemented';

export type NotificationScreen = 'rental' | 'requests' | 'vehicle';

// data of a push (contract): type, screen, rental_id, vehicle_id.
export type NotificationData = {
  type?: string;
  screen?: NotificationScreen;
  rental_id?: string;
  vehicle_id?: string;
};

export function notificationHref(_data: NotificationData): Href | null {
  return notImplemented('notificationHref');
}
