import { isSameValue } from '../change/item-changes.helpers';
import { toPlaylistTrackTitle } from '../playlist/playlist-track.helpers';
import type { NamedPlaylist, StepMusic, StepMusicValue } from './music-setting.domain';

export const defaultMusic = { type: 'alreadyPlaying' } as const;

export const fixedMusicTexts = {
  alreadyPlaying: 'What is already playing',
  silence: 'No music',
} as const;

export function toMusicSetting<Music extends StepMusic>(
  music: Music | undefined
): Music | typeof defaultMusic {
  return music ?? defaultMusic;
}

export function isSameMusicSetting(
  one: StepMusic | undefined,
  other: StepMusic | undefined
): boolean {
  const first = toMusicSetting(one);
  const second = toMusicSetting(other);
  return isSameValue(first, second);
}

export function toStepMusicText(value: StepMusicValue): string {
  if (value.type === 'playlist') {
    return value.name;
  }

  return value.type === 'track' ? value.title : fixedMusicTexts[value.type];
}

export function toStepMusicValue(
  music: StepMusic | undefined,
  playlists: NamedPlaylist[]
): StepMusicValue {
  const setting = toMusicSetting(music);

  if (setting.type === 'playlist') {
    const playlist = playlists.find(({ id }) => id === setting.playlistId);
    return { type: 'playlist', name: playlist?.name ?? '' };
  }

  return setting.type === 'track'
    ? { type: 'track', title: toPlaylistTrackTitle(setting.track) }
    : setting;
}
