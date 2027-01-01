import { createMusicPlayerMachine, type MusicPlayerActor } from '@run-my-day/core/music-player';
import { useActorRef } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useSignedInActor } from '../../device-data/hooks/use-signed-in-actor.hook';

export function useMusicPlayerActor(isShown: boolean): MusicPlayerActor {
  const { musicCatalog, trackPlays, playlistApi, musicSound, musicStore } = useAppClients();
  const [machine] = useState(() =>
    createMusicPlayerMachine({
      catalog: musicCatalog,
      trackPlays,
      playlists: playlistApi,
      sound: musicSound,
      store: musicStore,
      random: () => Math.random(),
    })
  );
  const actor = useActorRef(machine);
  useSignedInActor(actor, isShown);
  return actor;
}
