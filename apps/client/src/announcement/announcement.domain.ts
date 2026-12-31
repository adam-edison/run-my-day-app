import type { PlannedSound, RunQueues } from '@run-my-day/core/announcement';
import type { RunListActor, RunListSnapshot } from '@run-my-day/core/routine-run';
import type {
  SpeechPreparationActor,
  SpeechPreparationState,
  SpeechStoreInterface,
  SpokenAudio,
} from '@run-my-day/core/speech-preparation';
import type { PropsWithChildren } from 'react';

import type { ClockClientInterface } from '../clock/clock.domain';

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
  listRunnableTexts(signal: AbortSignal): Promise<string[]>;
}

export interface FollowedSounds {
  snapshot: RunListSnapshot;
  queues: RunQueues;
}

export interface RunFollowerInput {
  announcementPlayer: AnnouncementPlayerInterface;
  clock: ClockClientInterface;
  runList: RunListActor;
  speech: SpeechPreparationActor;
}

export interface PlayerPlan {
  sounds: PlannedSound[];
  nextTexts: string[];
  isRunGoing: boolean;
}

export interface AnnouncementPlayerInterface {
  readonly defaultSoundMilliseconds: number;
  follow(plan: PlayerPlan): void;
}

export interface PlayerClients {
  speechLibrary: SpeechLibraryInterface;
  clock: ClockClientInterface;
}

export type SoundSource = Pick<PlannedSound, 'sound' | 'text'>;

export interface QueuedSound {
  planned: PlannedSound;
  source: AudioBufferSourceNode | null;
  startsAt: number;
  endsAt: number;
  clockOffset: number;
}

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
