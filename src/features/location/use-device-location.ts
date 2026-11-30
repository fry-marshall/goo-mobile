import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';

export type DeviceLocation = { latitude: number; longitude: number };

export type LocationPermission = 'unknown' | 'granted' | 'denied';

export type DeviceLocationState = {
  location: DeviceLocation | null;
  permission: LocationPermission;
  request: () => Promise<DeviceLocation | null>;
};

async function currentPosition(): Promise<DeviceLocation | null> {
  try {
    const { coords } = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { latitude: coords.latitude, longitude: coords.longitude };
  } catch {
    return null;
  }
}

/** The phone's position when the user allowed it; a refusal is never an error. */
export function useDeviceLocation(): DeviceLocationState {
  const [location, setLocation] = useState<DeviceLocation | null>(null);
  const [permission, setPermission] = useState<LocationPermission>('unknown');

  useEffect(() => {
    let active = true;
    void (async () => {
      const { granted } = await Location.getForegroundPermissionsAsync().catch(() => ({
        granted: false,
      }));
      const position = granted ? await currentPosition() : null;
      if (!active) return;
      setLocation(position);
      setPermission(granted ? 'granted' : 'denied');
    })();
    return () => {
      active = false;
    };
  }, []);

  const request = useCallback(async () => {
    const answer = await Location.requestForegroundPermissionsAsync().catch(() => null);
    if (!answer?.granted) {
      // Refused for good: only the phone settings can allow it now.
      if (answer && !answer.canAskAgain) await Linking.openSettings().catch(() => undefined);
      setPermission('denied');
      return null;
    }
    const position = await currentPosition();
    setLocation(position);
    setPermission('granted');
    return position;
  }, []);

  return { location, permission, request };
}
