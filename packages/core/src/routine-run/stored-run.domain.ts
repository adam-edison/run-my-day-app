import type { BackgroundTask } from './background-task.domain';
import type { RunGroup, RunStep, SavedRun } from './routine-run.domain';
import type { RoutineRunFields } from './run-record.domain';

export type RunStepWithOneGroup = Omit<RunStep, 'groups'> & { group: RunGroup | null };

interface StoredSteps {
  steps: (RunStep | RunStepWithOneGroup)[];
}

type StoredRunWithSource = Omit<SavedRun, 'steps'> & StoredSteps;

type RunSavedWithoutSource = Omit<StoredRunWithSource, 'source' | 'name'> & RoutineRunFields;

export type StoredRun = StoredRunWithSource | RunSavedWithoutSource;

export type StoredBackgroundTask = Omit<BackgroundTask, 'steps'> & StoredSteps;
