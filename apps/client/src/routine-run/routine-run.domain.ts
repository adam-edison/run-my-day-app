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

export interface RunStepRowsProps {
  steps: RunStep[];
  currentIndex: number;
  onCurrentRowLayout?: (top: number) => void;
}

export interface RunStepBarProps {
  routineName: string;
  previousStep: RunStep | undefined;
  nextStep: RunStep | undefined;
  onPress: () => void;
}

export interface RunStepSheetProps extends RunStepListProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface RunCompleteProps {
  routineName: string;
  hasPlayed: boolean;
  onLeave: () => void;
}

export interface RunSaveNotesProps {
  notes: SaveNote[];
}

export interface CountdownProps {
  leftMilliseconds: number;
  totalMilliseconds: number;
}
