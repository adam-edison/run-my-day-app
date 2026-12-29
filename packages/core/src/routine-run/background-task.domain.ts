import type { RoutineRunContext, RunStep } from './routine-run.domain';
import type { StepExtension, StepRunRecord } from './run-record.domain';
import type { StepSave } from './run-save.domain';
import type { RunSource } from './run-source.domain';

export interface TaskOrigin {
  runId: string;
  source: RunSource;
  name: string;
  position: number;
}

export interface BackgroundTask {
  id: string;
  hostRunId: string;
  origin: TaskOrigin;
  timeZone: string;
  steps: RunStep[];
  currentIndex: number;
  startedAt: number;
  extendedMilliseconds: number;
  extensions: StepExtension[];
  endedAt: number | null;
  ends: BackgroundStepEnd[];
  skippedStepIds: string[];
}

export interface BackgroundStepEnd {
  endedAt: number;
  stepRun: StepRunRecord;
  extensions: StepExtension[];
  save: StepSave;
}

export interface TaskPlacement {
  ends: BackgroundStepEnd[];
  returning: RunStep[];
  awayTaskIds: string[];
  stoppedTaskIds: string[];
}

export interface BackgroundStep {
  id: string;
  stepTitle: string;
  estimateSeconds: number;
  countsFrom: number;
  endsAt: number;
  nextSteps: RunStep[];
}

export type StartedSteps = Pick<RoutineRunContext, 'steps' | 'currentIndex' | 'isStepStarted'>;
