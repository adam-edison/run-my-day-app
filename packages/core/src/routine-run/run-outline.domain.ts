import type { OutlineKind } from '../routine/routine-outline.domain';
import type { RoutineRunState } from './routine-run.domain';
import type { RunStep } from './run-step.domain';

export type RunProgress = Pick<
  RoutineRunState,
  'runId' | 'steps' | 'currentIndex' | 'skippedIndexes' | 'background'
>;

export type RunLinePhase = 'done' | 'skipped' | 'stopped' | 'current' | 'background' | 'left';

export interface RunPart {
  step: RunStep;
  index: number;
  isSkipped: boolean;
  backgroundEndsAt: number | null;
}

export interface RunOutlineLine {
  key: string;
  depth: number;
  kind: OutlineKind;
  name: string;
  detail: string;
  estimateSeconds: number;
  phase: RunLinePhase;
  backgroundEndsAt: number | null;
  fold: 'none' | 'keptOpen' | 'open' | 'closed';
}

export interface RunOutlineNode {
  line: Omit<RunOutlineLine, 'fold'>;
  isAroundCurrentStep: boolean;
  hasBackgroundStep: boolean;
  children: RunOutlineNode[];
}

export interface LoopDetail {
  number: number;
  count: number;
  phase: RunLinePhase;
}

export interface RunItemParts {
  parts: RunPart[];
  currentIndex: number;
  depth: number;
  knownPhase?: RunLinePhase | undefined;
}

export interface RunLevelParts extends RunItemParts {
  level: number;
}

export interface RunPlace {
  groupName: string;
  positionText: string;
}
