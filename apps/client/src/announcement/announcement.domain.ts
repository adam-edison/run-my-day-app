import type { AnnouncementVolumes, PlannedSound, RunQueues } from '@run-my-day/core/announcement';
import type { RunListActor, RunListSnapshot } from '@run-my-day/core/routine-run';
import type {
  SpeechPreparationActor,
  SpeechPreparationState,
  SpeechStoreInterface,
  SpokenAudio,
} from '@run-my-day/core/speech-preparation';
import type { AddedSound } from '@run-my-day/core/task';
import type { PropsWithChildren } from 'react';

import type { ClockClientInterface } from '../clock/clock.domain';
import type { SettingSwitchProps } from '../form/form.domain';
import type { LeveledSoundInterface } from '../music-player/music-player.domain';
import type { SoundStreamInterface } from '../sound-stream/sound-stream.domain';
import type { SoundFileStoreInterface } from '../own-sound/own-sound.domain';
import type { TrackSoundStoreInterface } from '../own-sound/step-track.domain';
import type { TestSentence } from './announcement-volume.domain';
import type { ChosenSound, OwnSoundStoreInterface } from './default-sound.domain';

export type TryableSound = ChosenSound | TestSentence | AddedSound;

export interface AnnouncementProviderProps extends PropsWithChildren {
  isShown: boolean;
}

export interface SpeechLibraryInterface extends SpeechStoreInterface {
  read(text: string): Promise<ArrayBuffer | null>;
}

export interface SpaceLimitClientInterface {
  read(): number;
  save(megabytes: number): void;
  readAllowedBytes(): Promise<number | null>;
}

export interface SpaceLimitState {
  spaceLimit: number;
  highestSpaceLimit: number;
  chooseSpaceLimit: (megabytes: number) => void;
}

export interface PreparedStateProps {
  state: SpeechPreparationState;
}

export interface VoiceStateProps extends PreparedStateProps {
  onTryAgain: () => void;
}

export interface AnnouncementSwitchProps extends Omit<SettingSwitchProps, 'note'> {
  words: string;
}

export interface VoiceProblem {
  text: string;
  retryLabel: string;
}

export interface SpeechTextApiInterface {
  listRunnableTexts(signal: AbortSignal, changedTaskId?: string): Promise<string[]>;
}

export interface RunSoundFiles {
  areOwnSoundsRead: boolean;
  lookedUpIds: ReadonlySet<string>;
  fileMilliseconds: ReadonlyMap<string, number>;
}

export interface FollowedSounds {
  snapshot: RunListSnapshot;
  queues: RunQueues;
}

export interface RunFollowerInput {
  announcementPlayer: AnnouncementPlayerInterface;
  clock: ClockClientInterface;
  musicSound: LeveledSoundInterface;
  runList: RunListActor;
  speech: SpeechPreparationActor;
  readAnnouncesFreeTime: () => boolean;
  readFiles: () => RunSoundFiles;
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
  changeDefaultSound(sound: ChosenSound): void;
  changeVolumes(volumes: AnnouncementVolumes): void;
  tryOut(sound: TryableSound): void;
  reloadFiles(): void;
}

export interface PlayerClients {
  speechLibrary: SpeechLibraryInterface;
  ownSounds: OwnSoundStoreInterface;
  soundFiles: SoundFileStoreInterface;
  trackSounds: TrackSoundStoreInterface;
  clock: ClockClientInterface;
  soundStream: SoundStreamInterface;
  musicSound: Pick<LeveledSoundInterface, 'isSounding' | 'followSounding'>;
}

export type SoundFiles = Omit<PlayerClients, 'clock' | 'soundStream' | 'musicSound'>;

export type SoundSource = { type: 'speech'; text: string } | TryableSound;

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
  sound: TryableSound;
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
  soundStream: SoundStreamInterface;
  onRunning: () => void;
  onEnded: () => void;
}

export interface OpenedOutput {
  context: AudioContext;
  voice: GainNode;
  defaultSound: GainNode;
}

export type SoundLoudness = 'voice' | 'defaultSound' | 'full';

export interface ReadySound {
  buffer: AudioBuffer;
  loudness: SoundLoudness;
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
