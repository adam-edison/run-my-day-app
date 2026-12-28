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
    isPlaying:
      snapshot.matches({ open: { music: { sounding: 'starting' } } }) ||
      snapshot.matches({ open: { music: { sounding: 'playing' } } }),
    nextTracks: next.map((queued, offset) => ({ queued, index: firstNext + offset })),
    message,
  };
}
