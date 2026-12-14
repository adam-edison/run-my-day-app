import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useAppUpdate() {
  const { appUpdate } = useAppClients();
  const subscribe = useMemo(() => appUpdate.subscribe.bind(appUpdate), [appUpdate]);
  const readWaiting = useMemo(() => appUpdate.isUpdateWaiting.bind(appUpdate), [appUpdate]);

  useEffect(() => appUpdate.start(), [appUpdate]);

  const isUpdateWaiting = useSyncExternalStore(subscribe, readWaiting, readWaiting);
  return { isUpdateWaiting };
}
