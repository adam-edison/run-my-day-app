import { useMemo, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';
import type { BuildSupportStatus } from '../app-update.domain';

export function useBuildSupportStatus(): BuildSupportStatus {
  const { contractVersionCheck } = useAppClients();
  const subscribe = useMemo(
    () => contractVersionCheck.subscribe.bind(contractVersionCheck),
    [contractVersionCheck]
  );
  const getSnapshot = useMemo(
    () => contractVersionCheck.getSnapshot.bind(contractVersionCheck),
    [contractVersionCheck]
  );
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
