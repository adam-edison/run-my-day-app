import type { CatalogTrack } from '@run-my-day/core/music-library';
import { toFileKey } from '@run-my-day/core/music-player';

import type { LibraryPlayer } from '../music-player.domain';
import { useMusicPlayer } from './use-music-player.hook';

export function useLibraryPlayer(tracks: CatalogTrack[]): LibraryPlayer {
  const { state, send } = useMusicPlayer();
  const { current, isPlaying, isAppSpeaking } = state;
  const currentKey = current === null ? null : toFileKey(current.file);

  return {
    currentKey,
    isPlaying,
    isAppSpeaking,
    playAll: () => send({ type: 'tracksRequested', tracks, index: 0 }),
    toggleTrack(track: CatalogTrack): void {
      if (toFileKey(track) === currentKey) {
        send({ type: isPlaying ? 'pauseRequested' : 'playRequested' });
      } else {
        send({ type: 'tracksRequested', tracks, index: tracks.indexOf(track) });
      }
    },
  };
}
