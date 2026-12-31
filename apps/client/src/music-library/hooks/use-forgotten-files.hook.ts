import type { MusicLibraryActor } from '@run-my-day/core/music-library-screen';
import { useEffect } from 'react';

import { useAppClients } from '../../app.context';

export function useForgottenFiles(actor: MusicLibraryActor): void {
  const { deviceData } = useAppClients();

  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (event === 'musicFileForgotten') {
          actor.send({ type: 'fileForgotten' });
        }
      }),
    [deviceData, actor]
  );
}
