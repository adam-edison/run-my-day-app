import type { StepMusic } from './music-setting.domain';

export type OwnMusic = Exclude<StepMusic, { type: 'alreadyPlaying' }>;

export interface MusicLayer {
  key: string;
  music: OwnMusic;
}

export interface PlacedLayer extends MusicLayer {
  startIndex: number;
}

export interface RunMusic {
  phase: 'none' | 'running' | 'paused';
  runIds: string[];
  isContinued: boolean;
  isWaiting: boolean;
  layers: MusicLayer[];
}
