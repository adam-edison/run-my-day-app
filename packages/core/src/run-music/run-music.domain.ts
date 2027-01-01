import type { Voice } from '../announcement/announcement.domain';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import type { StepMusic } from './music-setting.domain';

type OwnMusic = Exclude<StepMusic, { type: 'alreadyPlaying' }>;

export interface MusicLayer {
  key: string;
  music: OwnMusic;
}

export interface PlacedLayer extends MusicLayer {
  startIndex: number;
}

export type SentTask = Pick<BackgroundTask, 'id' | 'hostRunId' | 'steps' | 'currentIndex'>;

export interface MusicChange {
  at: number;
  key: string;
}

export interface MusicMoment {
  levelPercent: number;
  voice: Voice | null;
  changesAt: number | null;
}

export interface RunMusic {
  phase: 'none' | 'running' | 'paused';
  runIds: string[];
  isContinued: boolean;
  isWaiting: boolean;
  layers: MusicLayer[];
}
