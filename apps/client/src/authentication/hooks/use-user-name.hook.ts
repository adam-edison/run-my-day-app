import { useCallback, useSyncExternalStore } from 'react';

import { useAppClients } from '../../app.context';

export function useUserName(): string {
  const { sessionState } = useAppClients();
  const subscribe = useCallback(
    (onChange: () => void) => sessionState.subscribe(onChange),
    [sessionState]
  );
  const getUserName = useCallback(() => sessionState.getUserName(), [sessionState]);

  return useSyncExternalStore(subscribe, getUserName, getUserName);
}
