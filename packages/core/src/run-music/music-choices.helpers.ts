import { toActivePlaylists, toFoundPlaylists } from '../playlist/playlist-list.helpers';
import {
  toPlaylistTrack,
  toPlaylistTrackTitle,
  toTrackLengthText,
} from '../playlist/playlist-track.helpers';
import { toCountText } from '../task/task-estimate.helpers';
import type {
  MusicChoiceItem,
  MusicChoicesInput,
  NewMusicChoice,
  RoutineMusicChoiceItem,
  StepMusicChoiceItem,
  StepMusicChoicesInput,
} from './music-choices.domain';
import type { RoutineMusic, StepMusic } from './music-setting.domain';
import { defaultMusic, fixedMusicTexts, isSameMusicSetting } from './music-setting.helpers';

const fixedChoices: NewMusicChoice<RoutineMusic>[] = [
  { key: 'alreadyPlaying', name: fixedMusicTexts.alreadyPlaying, detail: '', music: defaultMusic },
  { key: 'silence', name: fixedMusicTexts.silence, detail: '', music: { type: 'silence' } },
];

export function toRoutineMusicChoices(input: MusicChoicesInput): RoutineMusicChoiceItem[] {
  const { music, playlists, search } = input;
  const active = toActivePlaylists(playlists);
  const found = toFoundPlaylists(active, search).map(({ id, name, entries }) => ({
    key: id,
    name,
    detail: toCountText(entries.length, 'track'),
    music: { type: 'playlist' as const, playlistId: id },
  }));
  const fixed = search.trim() === '' ? fixedChoices : [];
  return [...toChoices(fixed, music), ...toSection('Playlists', found, music)];
}

export function toStepMusicChoices(input: StepMusicChoicesInput): StepMusicChoiceItem[] {
  const { music, foundTracks } = input;
  const tracks = foundTracks.map(file => {
    const track = toPlaylistTrack(file);
    const length = toTrackLengthText(track.lengthInSeconds);
    return {
      key: `${file.folderId}/${file.path}`,
      name: toPlaylistTrackTitle(track),
      detail: track.artist === null ? length : `${track.artist}, ${length}`,
      music: { type: 'track' as const, track },
    };
  });
  return [...toRoutineMusicChoices(input), ...toSection('Tracks', tracks, music)];
}

function toSection<Music extends StepMusic>(
  name: string,
  choices: NewMusicChoice<Music>[],
  music: StepMusic | undefined
): MusicChoiceItem<Music>[] {
  return choices.length === 0
    ? []
    : [{ type: 'heading', key: name, name }, ...toChoices(choices, music)];
}

function toChoices<Music extends StepMusic>(
  choices: NewMusicChoice<Music>[],
  music: StepMusic | undefined
): MusicChoiceItem<Music>[] {
  return choices.map((choice, index) => ({
    ...choice,
    type: 'choice',
    isChosen: isSameMusicSetting(choice.music, music),
    isStriped: index % 2 === 1,
  }));
}
