import { notImplemented } from '@/lib/not-implemented';

export type DeviceLocation = { latitude: number; longitude: number };

export type LocationPermission = 'unknown' | 'granted' | 'denied';

export type DeviceLocationState = {
  location: DeviceLocation | null;
  permission: LocationPermission;
  request: () => Promise<DeviceLocation | null>;
};

export function useDeviceLocation(): DeviceLocationState {
  return notImplemented('useDeviceLocation');
}
