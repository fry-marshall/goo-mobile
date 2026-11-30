import * as Location from 'expo-location';
import { useState } from 'react';

import { geoReverse } from '@/api/generated/geo/geo';
import type { PlaceDetailsResponseDto } from '@/api/generated/model';

export type CurrentPlaceState = {
  status: 'idle' | 'locating' | 'denied' | 'failed';
  locate: () => Promise<PlaceDetailsResponseDto | null>;
};

/** "Ma position actuelle": the phone position, then its address and area from the API. */
export function useCurrentPlace(): CurrentPlaceState {
  const [status, setStatus] = useState<CurrentPlaceState['status']>('idle');

  async function locate(): Promise<PlaceDetailsResponseDto | null> {
    setStatus('locating');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setStatus('denied');
        return null;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const place = await geoReverse({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
      setStatus('idle');
      return place;
    } catch {
      setStatus('failed');
      return null;
    }
  }

  return { status, locate };
}
