import type { OutlineKind } from '../routine/routine-outline.domain';
import type { RoutineRunState } from './routine-run.domain';
import type { RunStep } from './saved-run.domain';

export type RunProgress = Pick<RoutineRunState, 'steps' | 'currentIndex' | 'skippedIndexes'>;

export type RunLinePhase = 'done' | 'skipped' | 'current' | 'left';

export interface RunPart {
  step: RunStep;
  index: number;
  isSkipped: boolean;
}

export interface RunOutlineLine {
  key: string;
  depth: number;
  kind: OutlineKind;
  name: string;
  detail: string;
  estimateSeconds: number;
  phase: RunLinePhase;
  fold: 'none' | 'keptOpen' | 'open' | 'closed';
}

export interface RunOutlineNode {
  line: Omit<RunOutlineLine, 'fold'>;
  isAroundCurrentStep: boolean;
  children: RunOutlineNode[];
}

export interface LoopDetail {
  number: number;
  count: number;
  phase: RunLinePhase;
}

export interface RunStepParts {
  parts: RunPart[];
  currentIndex: number;
  depth: number;
  knownPhase?: RunLinePhase;
}

export interface RunPlace {
  groupName: string;
  positionText: string;
}
