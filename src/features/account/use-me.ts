import { useEffect } from 'react';

import { useUsersGetMe } from '@/api/generated/users/users';
import { identify } from '@/features/monitoring/monitoring';

/** The signed-in user; `enabled` stays false for a visitor. */
export function useMe(enabled = true) {
  const me = useUsersGetMe({ query: { enabled } });
  const id = me.data?.id;
  // The crash reports and the events carry the account id, nothing else about the person.
  useEffect(() => {
    if (id) identify(id);
  }, [id]);
  return me;
}
