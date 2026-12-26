interface StepSetup {
  title: string;
  estimateSeconds: number;
  waitForDone?: boolean;
  loopCount?: number;
  groupId?: string;
}

interface GroupSetup {
  id: string;
  name: string;
  loopCount: number;
  position: number;
}

export interface TaskSetup {
  title: string;
  steps?: StepSetup[];
  groups?: GroupSetup[];
  due?: { date: string; time: string | null; isOptional: boolean } | null;
  repeat?: unknown;
  status?: string;
  priority?: string;
  notes?: string;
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

export interface RoutineSetup {
  id: string;
  name: string;
  contents: (CreatedTask | IncludedRoutine)[];
}

export interface RunScreenLayout {
  isPageInsideScreenWidth: boolean;
  arePartsOnScreen: boolean;
  arePartsApart: boolean;
  areTextsInsideTheirCards: boolean;
}

export interface RunStepsLayout {
  isPageInsideScreenWidth: boolean;
  isTopBarOnScreen: boolean;
  areRowTextsInsideTheList: boolean;
  areRowsApart: boolean;
  areRowsTallEnough: boolean;
}

export interface SavedTask {
  status: string;
  due: { date: string } | null;
  steps: { status: string; timeSpentSeconds: number | null; waitForDone: boolean }[];
}
