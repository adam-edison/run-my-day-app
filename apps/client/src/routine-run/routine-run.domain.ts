import type { RoutineRunState, RunStep, SaveNote } from '@run-my-day/core/routine-run';

export interface RoutineRunScreenProps {
  id: string;
  onLeave: () => void;
}

export interface RunStepPanelProps {
  state: RoutineRunState;
  now: number;
  onDone: () => void;
}

export interface RunStepListProps {
  routineName: string;
  steps: RunStep[];
  currentIndex: number;
}

export interface RunUpNextProps {
  routineName: string;
  nextStep: RunStep | undefined;
}

export interface RunCompleteProps {
  routineName: string;
  hasPlayed: boolean;
  onLeave: () => void;
}

export interface RunSaveNotesProps {
  notes: SaveNote[];
  isRetryingSave: boolean;
}

export interface CountdownProps {
  leftMilliseconds: number;
  totalMilliseconds: number;
}
