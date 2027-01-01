import {
  type NamedPlaylist,
  type StepMusic,
  toStepMusicText,
  toStepMusicValue,
} from '@run-my-day/core/run-music';

export function toMusicText(music: StepMusic | undefined, playlists: NamedPlaylist[]): string {
  const value = toStepMusicValue(music, playlists);
  return toStepMusicText(value) || 'Playlist';
}
