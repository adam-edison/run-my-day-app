import { useCallback, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useSignedInUserId(): string | null {
  const { sessionState, deviceData } = useAppClients();
  const subscribe = useCallback(
    (onChange: () => void) => sessionState.subscribe(onChange),
    [sessionState]
  );
  const readUserId = useCallback(() => sessionState.getUserId(), [sessionState]);
  const sessionUserId = useSyncExternalStore(subscribe, readUserId, readUserId);
  return sessionUserId ?? deviceData.readRememberedUser();
}
