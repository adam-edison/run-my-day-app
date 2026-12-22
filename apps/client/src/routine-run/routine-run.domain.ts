import type {
  RoutineRunEvent,
  RoutineRunState,
  RunOutlineLine,
  RunStep,
  SaveNote,
} from '@run-my-day/core/routine-run';

import type { PropsWithChildren } from 'react';

import type { DeviceDataInterface } from '../device-data/device-data.domain';

export type RoutineRunProviderProps = PropsWithChildren<{ isShown: boolean }>;

export interface RoutineRunScreenProps {
  id: string;
  onLeave: () => void;
  onMinimize: () => void;
}

export interface RunPillDockProps {
  isShown: boolean;
  bottom: number;
  onHeightChange: (height: number) => void;
}

export interface RunPillProps {
  state: RoutineRunState;
  now: number;
  onOpen: () => void;
}

export interface RunStepPanelProps {
  state: RoutineRunState;
  now: number;
  onDone: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export interface RunProgressProps {
  state: RoutineRunState;
  now: number;
}

export interface RunStepListProps {
  routineName: string;
  steps: RunStep[];
  currentIndex: number;
}

export interface RunStepRowsProps extends RunStepListProps {
  currentTimeText?: string;
  onCurrentRowLayout?: (top: number) => void;
}

export interface RunOutlineRowProps {
  line: RunOutlineLine;
  timeText: string;
  onLayoutTop?: (top: number) => void;
}

export interface RunStepNamesProps {
  step: RunStep;
}

export interface RunLoopBarsProps {
  number: number;
  count: number;
}

export type RunStepBarProps = RunProgressProps;

export interface RunStepSheetProps extends RunProgressProps {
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
  isOvertime: boolean;
  isPaused: boolean;
}

export interface RunControlsProps {
  routineName: string;
  isPaused: boolean;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
}

export interface RunStoppedProps {
  routineName: string;
  onLeave: () => void;
}

export interface RefusedStepRead {
  deviceData: DeviceDataInterface;
  stepIds: string[];
  notedEntryIds: Set<string>;
  onRefusal: (event: RoutineRunEvent) => void;
}
