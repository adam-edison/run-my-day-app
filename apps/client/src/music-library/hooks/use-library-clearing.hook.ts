import { useSelector } from '@xstate/react';

import { useProvidedMusicLibrary } from './use-provided-music-library.hook';

export function useLibraryClearing() {
  const actor = useProvidedMusicLibrary();
  const isReady = useSelector(actor, snapshot => snapshot.matches('ready'));
  const trackCount = useSelector(actor, ({ context }) => context.summary.trackCount);

  return {
    isReady,
    trackCount,
    clearLibrary(): void {
      actor.send({ type: 'clearRequested' });
    },
  };
}
