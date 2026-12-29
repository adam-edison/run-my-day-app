import type { PlannedSound, SpeechSources } from '@run-my-day/core/announcement';
import type { SpeechStoreInterface, SpokenAudio } from '@run-my-day/core/speech-preparation';
import type { PropsWithChildren } from 'react';

import type { ClockClientInterface } from '../clock/clock.domain';

export interface AnnouncementProviderProps extends PropsWithChildren {
  isShown: boolean;
}

export interface SpeechLibraryInterface extends SpeechStoreInterface {
  read(text: string): Promise<ArrayBuffer | null>;
}

export interface VoiceProblem {
  text: string;
  retryLabel: string;
}

export type RunnableItems = Pick<SpeechSources, 'routines' | 'tasks'>;

export interface PlayerPlan {
  sounds: PlannedSound[];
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

export interface ScheduledSound {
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
