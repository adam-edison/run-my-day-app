import type { MusicPlayerSnapshot, MusicPlayerState } from './music-player.domain';

export function toMusicPlayerState(snapshot: MusicPlayerSnapshot): MusicPlayerState {
  const { queue, message } = snapshot.context;
  const { source, tracks, index } = queue;
  return {
    current: tracks[index] ?? null,
    source,
    isPlaying: isMusicPlaying(snapshot),
    message,
  };
}

export function isSameMusic(before: MusicPlayerSnapshot, after: MusicPlayerSnapshot): boolean {
  const isSameQueue = before.context.queue === after.context.queue;
  const isSameMessage = before.context.message === after.context.message;
  return isSameQueue && isSameMessage && isMusicPlaying(before) === isMusicPlaying(after);
}

function isMusicPlaying(snapshot: MusicPlayerSnapshot): boolean {
  return (
    snapshot.matches({ open: { music: { sounding: 'starting' } } }) ||
    snapshot.matches({ open: { music: { sounding: 'playing' } } })
  );
}
