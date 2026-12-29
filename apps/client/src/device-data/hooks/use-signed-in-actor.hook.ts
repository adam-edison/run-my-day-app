import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';
import type { SignedInActor } from '../device-data.domain';
import { useSignedInUserId } from './use-signed-in-user-id.hook';

export function useSignedInActor(actor: SignedInActor, isShown: boolean): void {
  const { deviceData } = useAppClients();
  const userId = useSignedInUserId();

  useEffect(() => {
    if (!isShown || userId === null) {
      return;
    }

    void deviceData.openFor(userId);
    actor.send({ type: 'opened' });
    return () => actor.send({ type: 'closed' });
  }, [isShown, userId, deviceData, actor]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', appState => {
      if (appState !== 'active') {
        actor.send({ type: 'pageHidden' });
      }
    });
    return () => subscription.remove();
  }, [actor]);
}
