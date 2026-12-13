import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';

export type DeviceLocation = { latitude: number; longitude: number };

export type LocationPermission = 'unknown' | 'granted' | 'denied';

export type DeviceLocationState = {
  location: DeviceLocation | null;
  permission: LocationPermission;
  /** Allowed, and the phone is still finding where it is. */
  locating: boolean;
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

/** The position the phone already knows, at once (null when it has none, or a too old one). */
async function lastKnownPosition(): Promise<DeviceLocation | null> {
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS });
    return last ? { latitude: last.coords.latitude, longitude: last.coords.longitude } : null;
  } catch {
    return null;
  }
}

const LAST_KNOWN_MAX_AGE_MS = 10 * 60 * 1000;

/**
 * The phone's position when the user allowed it; a refusal is never an error. The permission is
 * known at once: finding the position can take seconds on Android, and nothing waits for it
 * but the place of the cars (Shallmar, 13/12).
 */
export function useDeviceLocation(): DeviceLocationState {
  const [location, setLocation] = useState<DeviceLocation | null>(null);
  const [permission, setPermission] = useState<LocationPermission>('unknown');
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { granted } = await Location.getForegroundPermissionsAsync().catch(() => ({
        granted: false,
      }));
      if (!active) return;
      if (!granted) {
        setPermission('denied');
        return;
      }
      setLocating(true);
      setPermission('granted');
      const last = await lastKnownPosition();
      if (active && last) setLocation(last);
      const position = await currentPosition();
      if (!active) return;
      if (position) setLocation(position);
      setLocating(false);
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

  return { location, permission, locating, request };
}
