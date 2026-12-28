import {
  createMusicLibraryScreenMachine,
  type MusicLibraryActor,
} from '@run-my-day/core/music-library-screen';
import { useActorRef, useSelector } from '@xstate/react';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';
import { useSignedInUserId } from '../../device-data/hooks/use-signed-in-user-id.hook';
import { useKeptScreenOn } from '../../screen-wake-lock/hooks/use-kept-screen-on.hook';

export function useMusicLibraryActor(isShown: boolean): MusicLibraryActor {
  const { musicCatalog, musicFolderAccess, clock, deviceData } = useAppClients();
  const [machine] = useState(() =>
    createMusicLibraryScreenMachine({
      catalog: musicCatalog,
      folderAccess: musicFolderAccess,
      clock,
    })
  );
  const actor = useActorRef(machine);
  const userId = useSignedInUserId();

  useEffect(() => {
    if (!isShown) {
      return;
    }

    if (userId !== null) {
      void deviceData.openFor(userId);
    }

    actor.send({ type: 'opened' });
    return () => actor.send({ type: 'closed' });
  }, [isShown, userId, deviceData, actor]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', appState =>
      actor.send({ type: appState === 'active' ? 'pageShown' : 'pageHidden' })
    );
    return () => subscription.remove();
  }, [actor]);

  const isScanning = useSelector(actor, snapshot => snapshot.matches('scanning'));
  useKeptScreenOn(isScanning);

  return actor;
}
