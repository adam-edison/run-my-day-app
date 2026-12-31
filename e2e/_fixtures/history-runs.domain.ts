import type { CreatedTask } from './routine-run.domain';

export interface LoggedPlace {
  entryKey: string;
  routines?: { key: string; name: string }[];
  groups?: { id: string; name: string; roundNumber: number; roundCount: number }[];
  loopNumber?: number;
  loopCount?: number;
}

export interface LoggedStep {
  task: CreatedTask;
  place: LoggedPlace;
  realSeconds: number;
  outcome?: 'done' | 'skipped' | 'interrupted';
  pausedSeconds?: number;
  addedSeconds?: number;
}

export interface LoggedRun {
  runId: string;
  source: { taskId: string } | { routineId: string; routineName: string };
  outcome: 'complete' | 'incomplete';
  steps: LoggedStep[];
}

export interface RowLines {
  left: number;
  top: number;
  bottom: number;
}
