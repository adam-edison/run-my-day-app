import type { RunStep, StepSave } from './routine-run.domain';
import type { StepExtension, StepRunRecord } from './run-record.domain';

export interface TaskOrigin {
  runId: string;
  routineId: string;
  routineName: string;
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
  skippedStepIds: string[];
}

export interface BackgroundStepEnd {
  stepRun: StepRunRecord;
  extensions: StepExtension[];
  save: StepSave;
}

export interface TaskPlacement {
  returning: RunStep[];
  awayTaskIds: string[];
}

export interface SettledBackground {
  tasks: BackgroundTask[];
  ends: { origin: TaskOrigin; end: BackgroundStepEnd }[];
}

export interface BackgroundStep {
  id: string;
  stepTitle: string;
  estimateSeconds: number;
  startedAt: number;
  endsAt: number;
  nextSteps: RunStep[];
}
