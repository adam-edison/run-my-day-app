import type { CatalogTrack } from '../music-library/music-library.domain';
import type { Playlist } from '../playlist/playlist.domain';
import type { RoutineMusic, StepMusic } from './music-setting.domain';

export interface MusicChoicesInput {
  music: StepMusic | undefined;
  playlists: Playlist[];
  search: string;
}

export interface StepMusicChoicesInput extends MusicChoicesInput {
  foundTracks: CatalogTrack[];
}

export interface MusicChoice<Music extends StepMusic> {
  type: 'choice';
  key: string;
  name: string;
  detail: string;
  music: Music;
  isChosen: boolean;
  isStriped: boolean;
}

interface MusicChoiceHeading {
  type: 'heading';
  key: string;
  name: string;
}

export type MusicChoiceItem<Music extends StepMusic> = MusicChoice<Music> | MusicChoiceHeading;

export type NewMusicChoice<Music extends StepMusic> = Pick<
  MusicChoice<Music>,
  'key' | 'name' | 'detail' | 'music'
>;

export type RoutineMusicChoiceItem = MusicChoiceItem<RoutineMusic>;

export type StepMusicChoiceItem = MusicChoiceItem<StepMusic>;
