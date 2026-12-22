import {
  createMusicLibraryScreenMachine,
  type MusicLibraryActor,
} from '@run-my-day/core/music-library-screen';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useSignedInUserId } from '../../device-data/hooks/use-signed-in-user-id.hook';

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

  return actor;
}
