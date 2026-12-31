interface StepSetup {
  title: string;
  estimateSeconds: number;
  waitForDone?: boolean;
  runsInBackground?: boolean;
  loopCount?: number;
  groupId?: string;
}

interface GroupSetup {
  id: string;
  name: string;
  loopCount: number;
  position: number;
  parentGroupId?: string;
}

export interface TaskSetup {
  title: string;
  steps?: StepSetup[];
  groups?: GroupSetup[];
  due?: { date: string; time: string | null; timeZone?: string; isOptional: boolean } | null;
  repeat?: unknown;
  status?: string;
  priority?: string;
  notes?: string;
  extraCompletions?: boolean;
}

interface CreatedStep {
  id: string;
  title: string;
}

export interface CreatedTask {
  id: string;
  steps: CreatedStep[];
}

export interface ArchivableTask {
  title: string;
  steps: { id: string; title: string; estimateSeconds: number }[];
  due: unknown;
  repeat: unknown;
}

export interface IncludedRoutine {
  routineId: string;
}

export interface IncludedView {
  taskViewId: string;
}

export interface RoutineSetup {
  id: string;
  name: string;
  contents: (CreatedTask | IncludedRoutine | IncludedView)[];
}

export interface SavedTask {
  status: string;
  due: { date: string } | null;
  steps: { status: string; timeSpentSeconds: number | null; waitForDone: boolean }[];
}
