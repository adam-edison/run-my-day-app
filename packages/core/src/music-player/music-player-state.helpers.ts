import type { MusicPlayerSnapshot, MusicPlayerState } from './music-player.domain';

export function toMusicPlayerState(snapshot: MusicPlayerSnapshot): MusicPlayerState {
  const { queue, message, voice } = snapshot.context;
  const { source, tracks, index } = queue;
  return {
    current: tracks[index] ?? null,
    source,
    isPlaying: isMusicPlaying(snapshot),
    isAppSpeaking: voice !== null,
    message,
  };
}

export function isSameMusic(before: MusicPlayerSnapshot, after: MusicPlayerSnapshot): boolean {
  const isSameQueue = before.context.queue === after.context.queue;
  const isSameMessage = before.context.message === after.context.message;
  const isSameVoice = before.context.voice === after.context.voice;
  const isSamePlay = isMusicPlaying(before) === isMusicPlaying(after);
  return isSameQueue && isSameMessage && isSameVoice && isSamePlay;
}

function isMusicPlaying(snapshot: MusicPlayerSnapshot): boolean {
  const isSounding =
    snapshot.matches({ open: { music: { sounding: 'starting' } } }) ||
    snapshot.matches({ open: { music: { sounding: 'playing' } } });
  return isSounding && snapshot.context.voice !== 'pause';
}
