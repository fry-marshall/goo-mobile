import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';

// isInternetReachable is null until NetInfo has checked: only a definite false means offline.
function isOnline(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

/** Wires TanStack Query's onlineManager to the device network status. */
export function setupOnlineManager(): () => void {
  let unsubscribe: (() => void) | undefined;
  onlineManager.setEventListener((setOnline) => {
    unsubscribe = NetInfo.addEventListener((state) => setOnline(isOnline(state)));
    return unsubscribe;
  });
  return () => unsubscribe?.();
}
