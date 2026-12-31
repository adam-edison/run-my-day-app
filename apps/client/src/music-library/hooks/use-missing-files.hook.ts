import type { MusicLibraryActor } from '@run-my-day/core/music-library-screen';
import { useEffect } from 'react';

import { useAppClients } from '../../app.context';

export function useMissingFiles(actor: MusicLibraryActor): void {
  const { deviceData } = useAppClients();

  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (event === 'missingFilesChanged') {
          actor.send({ type: 'missingFilesChanged' });
        }
      }),
    [deviceData, actor]
  );
}
