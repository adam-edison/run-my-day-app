import type { OutlineKind } from '../routine/routine-outline.domain';
import type { RoutineRunState, RunStep } from './routine-run.domain';

export type RunProgress = Pick<RoutineRunState, 'routineName' | 'steps' | 'currentIndex'>;

export type RunLinePhase = 'done' | 'current' | 'left';

export interface RunPart {
  step: RunStep;
  index: number;
}

export interface RunOutlineLine {
  key: string;
  depth: number;
  kind: OutlineKind;
  name: string;
  position: string | null;
  estimateSeconds: number;
  phase: RunLinePhase;
}
