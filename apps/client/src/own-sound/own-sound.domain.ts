import type {
  CreateOwnSoundRequest,
  DeleteOwnSoundRequest,
  OwnSound,
  RenameOwnSoundRequest,
  SaveOwnSoundResult,
} from '@run-my-day/core/own-sound';
import type { SpeechFile } from '@run-my-day/core/speech-preparation';

import type { NewOwnSound } from '../announcement/default-sound.domain';
import type { DeviceClientInput, DeviceDataInterface } from '../device-data/device-data.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface OwnSoundApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type OwnSoundServerRejection = 'invalid' | 'notFound' | 'unauthorized' | 'forbidden';

export type OwnSoundServerResult =
  { type: 'saved' } | { type: 'rejected'; rejection: OwnSoundServerRejection };

type OwnSoundSend<Request> = (
  request: Request,
  signal: AbortSignal
) => Promise<OwnSoundServerResult>;

export interface OwnSoundServerInterface {
  createOwnSound: OwnSoundSend<CreateOwnSoundRequest>;
  renameOwnSound: OwnSoundSend<RenameOwnSoundRequest>;
  deleteOwnSound: OwnSoundSend<DeleteOwnSoundRequest>;
}

export interface ListedOwnSound extends OwnSound {
  fileMilliseconds: number | null;
}

export interface SoundFileStoreInterface {
  readSoundFile(id: string): Promise<ArrayBuffer | null>;
}

export interface OwnSoundApiInterface extends SoundFileStoreInterface {
  listOwnSounds(signal: AbortSignal): Promise<ListedOwnSound[]>;
  countSteps(id: string): Promise<number>;
  addOwnSound(sound: NewOwnSound, signal: AbortSignal): Promise<SaveOwnSoundResult>;
  renameOwnSound(
    sound: Pick<OwnSound, 'id' | 'name'>,
    signal: AbortSignal
  ): Promise<SaveOwnSoundResult>;
  saveSoundFile(id: string, file: SpeechFile): Promise<void>;
  removeOwnSound(id: string, signal: AbortSignal): Promise<void>;
}

export interface DeviceOwnSoundClientInput extends DeviceClientInput {
  deviceData: DeviceDataInterface;
}
