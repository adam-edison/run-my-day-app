import type { PlannedSound } from '@run-my-day/core/announcement';
import type {
  SpeechPreparationState,
  SpeechStoreInterface,
  SpokenAudio,
} from '@run-my-day/core/speech-preparation';
import type { AddedSound } from '@run-my-day/core/task';
import type { PropsWithChildren } from 'react';

import type { ClockClientInterface } from '../clock/clock.domain';
import type { SoundFileStoreInterface } from '../own-sound/own-sound.domain';
import type { TrackSoundStoreInterface } from '../own-sound/step-track.domain';
import type { ChosenSound, OwnSoundStoreInterface } from './default-sound.domain';

export interface AnnouncementProviderProps extends PropsWithChildren {
  isShown: boolean;
}

export interface SpeechLibraryInterface extends SpeechStoreInterface {
  read(text: string): Promise<ArrayBuffer | null>;
}

export interface PreparedStateProps {
  state: SpeechPreparationState;
}

export interface VoiceStateProps extends PreparedStateProps {
  onTryAgain: () => void;
}

export interface VoiceProblem {
  text: string;
  retryLabel: string;
}

export interface SpeechTextApiInterface {
  listRunnableTexts(signal: AbortSignal, changedTaskId?: string): Promise<string[]>;
}

export interface RunSoundFiles {
  lookedUpIds: ReadonlySet<string>;
  fileMilliseconds: ReadonlyMap<string, number>;
}

export interface PlayerPlan {
  sounds: PlannedSound[];
  nextTexts: string[];
  nextSounds?: AddedSound[];
  isRunGoing: boolean;
}

export interface AnnouncementPlayerInterface {
  readonly defaultSoundMilliseconds: number;
  readonly canVibrate: boolean;
  follow(plan: PlayerPlan): void;
  changeDefaultSound(sound: ChosenSound, volume: number): void;
  tryOut(sound: ChosenSound | AddedSound): void;
  reloadFiles(): void;
}

export interface PlayerClients {
  speechLibrary: SpeechLibraryInterface;
  ownSounds: OwnSoundStoreInterface;
  soundFiles: SoundFileStoreInterface;
  trackSounds: TrackSoundStoreInterface;
  clock: ClockClientInterface;
}

export type SoundFiles = Omit<PlayerClients, 'clock'>;

export type SoundSource = { type: 'speech'; text: string } | ChosenSound | AddedSound;

export interface PlacedSound {
  source: Pick<AudioBufferSourceNode, 'stop'> | null;
  listKey: string | null;
  startsAt: number;
  endsAt: number;
}

export interface QueuedSound extends PlacedSound {
  planned: PlannedSound;
  isSkipped: boolean;
  clockOffset: number;
}

export interface TriedSound extends PlacedSound {
  sound: ChosenSound | AddedSound;
  pressedAt: number;
  busySince: number;
  busyUntil: number;
}

export interface AudioMoment {
  now: number;
  currentTime: number;
  clockOffset: number;
}

export interface SoundOutputInput {
  clock: ClockClientInterface;
  onRunning: () => void;
  onEnded: () => void;
}

export interface ReadySound {
  buffer: AudioBuffer;
  isAtVolume: boolean;
  isVibration: boolean;
}

export type SoundReadiness = { type: 'waiting' | 'skipped' } | { type: 'ready'; ready: ReadySound };

export type VoiceAnswer =
  | { type: 'opened' }
  | { type: 'downloaded'; loadedBytes: number; totalBytes: number }
  | ({ type: 'spoken' } & SpokenAudio)
  | { type: 'failed'; reason: string };

export interface PendingAnswer {
  reject(error: Error): void;
}

export type VoiceRequest =
  | { type: 'open'; modelFolder: string; runtimeFolder: string; voice: string }
  | { type: 'speak'; text: string };
