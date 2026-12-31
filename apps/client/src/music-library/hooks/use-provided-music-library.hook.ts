import type { MusicLibraryActor } from '@run-my-day/core/music-library-screen';
import { useContext } from 'react';

import { MusicLibraryContext } from '../music-library.context';

export function useProvidedMusicLibrary(): MusicLibraryActor {
  const actor = useContext(MusicLibraryContext);

  if (actor === null) {
    throw new Error('MusicLibraryContext provider is missing');
  }

  return actor;
}
