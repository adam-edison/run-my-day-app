import type { PlaylistPlayer, PlaylistPlayerInput } from '../music-player.domain';
import { useMusicPlayer } from './use-music-player.hook';

export function usePlaylistPlayer({ id, order, places }: PlaylistPlayerInput): PlaylistPlayer {
  const { state, send } = useMusicPlayer();
  const { current, source, isPlaying, isAppSpeaking } = state;
  const isSource = source.type === 'playlist' && source.playlistId === id;
  const currentKey = isSource && current !== null ? current.key : null;

  const playlist = { id, order, places };

  return {
    currentKey,
    isPlaying,
    isAppSpeaking,
    playAll: () => send({ type: 'playlistRequested', playlist: { ...playlist, startKey: null } }),
    playFrom: key => send({ type: 'playlistRequested', playlist: { ...playlist, startKey: key } }),
    togglePlace(key: string): void {
      if (key === currentKey) {
        send({ type: isPlaying ? 'pauseRequested' : 'playRequested' });
      } else {
        send({ type: 'playlistRequested', playlist: { ...playlist, startKey: key } });
      }
    },
  };
}
