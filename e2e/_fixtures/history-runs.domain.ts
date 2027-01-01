import type { CreatedTask } from './routine-run.domain';

interface LoggedPlace {
  entryKey: string;
  routines?: { key: string; name: string }[];
  groups?: { id: string; name: string; roundNumber: number; roundCount: number }[];
  loopNumber?: number;
  loopCount?: number;
}

interface LoggedStep {
  task: CreatedTask;
  place: LoggedPlace;
  realSeconds: number;
  outcome?: 'done' | 'skipped' | 'interrupted';
  stopReason?: 'viewTimeUp' | 'blockEnded';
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
