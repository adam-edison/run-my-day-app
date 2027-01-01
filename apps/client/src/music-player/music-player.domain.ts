import type { CatalogTrack } from '@run-my-day/core/music-library';
import type {
  MusicFile,
  MusicPlayerEvent,
  MusicPlayerState,
  MusicSoundInterface,
  PlaylistPlace,
  QueuedTrack,
} from '@run-my-day/core/music-player';
import type { PropsWithChildren } from 'react';

import type { DeviceDataInterface } from '../device-data/device-data.domain';
import type { SoundStreamInterface } from '../sound-stream/sound-stream.domain';

export interface MusicStoreClientInput {
  deviceData: DeviceDataInterface;
}

export type OpenedMusicFile =
  { type: 'opened'; file: Blob } | { type: 'refused' } | { type: 'notFound' } | { type: 'gone' };

export interface MusicFilesInterface {
  openFile(file: MusicFile): Promise<OpenedMusicFile>;
}

export interface LeveledSoundInterface extends MusicSoundInterface {
  readonly isSounding: boolean;
  setLevel(percent: number): void;
  followSounding(onChange: () => void): void;
}

export interface MusicSoundClientInput {
  musicFiles: MusicFilesInterface;
  soundStream: SoundStreamInterface;
  createElement?: () => HTMLAudioElement;
}

export type MusicPlayerProviderProps = PropsWithChildren<{ isShown: boolean }>;

type SendToMusic = (event: MusicPlayerEvent) => void;

export interface MusicPlayer {
  state: MusicPlayerState;
  send: SendToMusic;
}

export interface LibraryPlayer {
  currentKey: string | null;
  isPlaying: boolean;
  isAppSpeaking: boolean;
  playAll: () => void;
  toggleTrack: (track: CatalogTrack) => void;
}

export interface PlaylistPlayer {
  currentKey: string | null;
  isPlaying: boolean;
  isAppSpeaking: boolean;
  playAll: () => void;
  playFrom: (key: string) => void;
  togglePlace: (key: string) => void;
}

export interface PlaylistPlayerInput {
  id: string;
  order: 'inOrder' | 'shuffle';
  places: PlaylistPlace[];
}

export interface PlayingMusicProps extends MusicPlayer {
  current: QueuedTrack;
}

export interface MusicButtonsProps {
  isPlaying: boolean;
  isDisabled: boolean;
  send: SendToMusic;
}

export interface SeekSliderProps {
  lengthInSeconds: number;
  isDisabled: boolean;
}

export interface PlayingTrackDetailsProps {
  file: MusicFile;
  onClose: () => void;
}
