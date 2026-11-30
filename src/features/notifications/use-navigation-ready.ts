import { useNavigationContainerRef } from 'expo-router';
import { useEffect, useState } from 'react';

/**
 * True once the root navigator can take router.push. Unlike useRootNavigationState, it does not
 * throw when the hook is mounted outside the router (hooks shared with tests and providers).
 */
export function useNavigationReady(): boolean {
  const navigationRef = useNavigationContainerRef();
  const [ready, setReady] = useState(() => navigationRef.isReady());

  useEffect(() => {
    if (ready) return;
    const check = () => {
      if (navigationRef.isReady()) setReady(true);
    };
    check();
    return navigationRef.addListener('state', check);
  }, [navigationRef, ready]);

  return ready;
}
