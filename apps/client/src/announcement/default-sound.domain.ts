import type {
  DefaultSound,
  DefaultSoundName,
  DefaultSoundSettings,
  SaveDefaultSoundRequest,
} from '@run-my-day/core/announcement';
import type { SpeechFile } from '@run-my-day/core/speech-preparation';

import type { DeviceDataInterface, DeviceLoaderInterface } from '../device-data/device-data.domain';
import type { IdClientInterface } from '../id/id.domain';
import type { MusicTagsInterface } from '../music-library/music-library.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

type AppSound = { type: 'app' } & Pick<DefaultSound, 'address' | 'milliseconds'>;

interface DeviceSound {
  type: 'own';
  id: string;
  milliseconds: number;
}

export type ChosenSound = AppSound | DeviceSound;

export interface NewOwnSound extends SpeechFile {
  name: string;
  title?: string | undefined;
}

export interface OwnSound {
  id: string;
  name: string;
  milliseconds: number;
  isUsed: boolean;
}

export interface DefaultSoundChoice extends DefaultSoundSettings {
  ownSound: OwnSound | null;
}

export interface OwnSoundStoreInterface {
  readOwnSound(id: string): Promise<ArrayBuffer | null>;
}

export interface DefaultSoundApiInterface extends OwnSoundStoreInterface {
  readChoice(): Promise<DefaultSoundChoice>;
  pickSound(sound: DefaultSoundName): Promise<void>;
  saveOwnSound(sound: NewOwnSound): Promise<void>;
  pickOwnSound(): Promise<void>;
}

export type PickedFile = { type: 'sound'; sound: NewOwnSound } | { type: 'notASound' };

export interface SoundPickerClientInput {
  musicTags: MusicTagsInterface;
}

export interface SoundPickerInterface {
  pickSound(): Promise<PickedFile | null>;
}

export interface SoundRowProps {
  name: string;
  isPicked: boolean;
  onPick: () => void;
  onPlay: () => void;
}

export interface DefaultSoundApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type DefaultSoundRejection = 'invalidSound' | 'unauthorized' | 'forbidden';

export type SaveDefaultSoundResult =
  { type: 'saved' } | { type: 'rejected'; rejection: DefaultSoundRejection };

export interface DefaultSoundServerInterface {
  saveDefaultSound(
    request: SaveDefaultSoundRequest,
    signal: AbortSignal
  ): Promise<SaveDefaultSoundResult>;
}

export interface DeviceDefaultSoundClientInput {
  deviceData: DeviceDataInterface;
  deviceLoader: DeviceLoaderInterface;
  ids: IdClientInterface;
}
