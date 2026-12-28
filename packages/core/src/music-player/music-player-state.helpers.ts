import type { MusicPlayerSnapshot, MusicPlayerState } from './music-player.domain';

const SHOWN_NEXT_TRACKS = 5;

export function toMusicPlayerState(snapshot: MusicPlayerSnapshot): MusicPlayerState {
  const { queue, message } = snapshot.context;
  const { source, tracks, index } = queue;
  const firstNext = index + 1;
  const next = tracks.slice(firstNext, firstNext + SHOWN_NEXT_TRACKS);
  return {
    current: tracks[index] ?? null,
    source,
    isPlaying: isMusicPlaying(snapshot),
    nextTracks: next.map((queued, offset) => ({ queued, index: firstNext + offset })),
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
