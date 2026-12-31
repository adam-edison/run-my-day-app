import type {
  BackgroundStep,
  RoutineRunState,
  RunBarTime,
  RunListEvent,
  RunOutlineLine,
  RunSource,
  RunStep,
  SaveNote,
  WaitingRun,
} from '@run-my-day/core/routine-run';
import type { SaveStatus } from '@run-my-day/core/task-editor';
import type { ComponentType, PropsWithChildren, ReactNode } from 'react';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';

import type { DeviceDataInterface } from '../device-data/device-data.domain';
import type { IconProps } from '../form/form.domain';
import type { KeptScreenOn } from '../screen-wake-lock/screen-wake-lock.domain';

export type StartedRunPhase = 'none' | 'running' | 'paused';

export type RoutineRunProviderProps = PropsWithChildren<{ isShown: boolean }>;

export interface RunPage {
  state: RoutineRunState;
  waitingRuns: WaitingRun[];
  now: number;
  screenOn: KeptScreenOn;
  isGoing: boolean;
  send: (event: RunListEvent) => void;
}

export interface RunSourceProps {
  source: RunSource;
}

export interface RunStartInput extends RunSourceProps {
  canStart: boolean;
  saveStatus: SaveStatus;
  isSettled: boolean;
}

export interface RunTitleButtonProps {
  action: 'restore' | 'start' | 'open' | 'resume';
  isBusy: boolean;
  canPress: boolean;
  onPress: () => void;
}

export interface MinimizeButtonProps {
  sourceType: RunSource['type'];
  onPress: () => void;
}

export interface RoutineRunScreenProps extends RunSourceProps {
  onMinimize: () => void;
  onOpenSteps: () => void;
}

export interface RunStartProps {
  sourceType: RunSource['type'];
  phase: RoutineRunState['phase'];
  onRetry: () => void;
  onMinimize: () => void;
}

export interface CurrentRunProps {
  run: RunPage;
  onMinimize: () => void;
  onOpenSteps: () => void;
}

export interface RunLinkProps {
  state: RoutineRunState;
  now: number;
  style?: StyleProp<ViewStyle>;
  children: (stepTitle: string, time: RunBarTime) => ReactNode;
}

export interface RunBarProps {
  isShown: boolean;
}

export interface RunStepPanelProps {
  state: RoutineRunState;
  now: number;
  send: RunPage['send'];
}

export interface RunMenuProps {
  onPauseFor: (lengthSeconds: number) => void;
  onSkipTask: (event: GestureResponderEvent) => void;
}

export interface StopRunDialogProps {
  name: string;
  isOpen: boolean;
  onStop: () => void;
  onClose: () => void;
}

export interface AddTimeButtonProps {
  currentIndex?: number;
  stepTitle?: string;
  onExtend: (addedSeconds: number) => void;
}

export interface RunLengthDialogProps {
  title: string;
  chooseLabel: string;
  isOpen: boolean;
  onChoose: (lengthSeconds: number) => void;
  onClose: () => void;
}

export interface RunLengthEntryProps {
  chooseLabel: string;
  isShown: boolean;
  onChoose: (lengthSeconds: number) => void;
}

export interface RunStepNameProps {
  step: RunStep;
}

export type RunStepHeadingProps = PropsWithChildren<{
  title: string;
  reason: string | null;
}>;

export interface RunWaitPanelProps {
  step: BackgroundStep;
  now: number;
  onExtend: (addedSeconds: number) => void;
}

type ExtendBackgroundStep = (id: string, addedSeconds: number) => void;

export interface WaitingSheetProps {
  steps: BackgroundStep[];
  now: number;
  isOpen: boolean;
  onExtend: ExtendBackgroundStep;
  onClose: () => void;
}

export interface WaitingSheetRowProps {
  step: BackgroundStep;
  now: number;
  onExtend: ExtendBackgroundStep;
}

export interface BackgroundStepLineProps {
  shownStep: BackgroundStep;
  steps: BackgroundStep[];
  now: number;
  onExtend: ExtendBackgroundStep;
}

export interface RunNextStepProps {
  nextStep: RunStep | undefined;
  onPress: () => void;
}

export interface WaitingRunLineProps {
  waitingRuns: WaitingRun[];
  onResume: (runId: string) => void;
}

export interface RunStepsProps {
  state: RoutineRunState;
  now: number;
}

export interface RunStepRowsProps extends RunStepsProps {
  onCurrentRowLayout: (top: number) => void;
}

export interface RunOutlineRowContentsProps {
  line: RunOutlineLine;
  timeText: string;
}

export interface RunOutlineRowProps extends RunOutlineRowContentsProps {
  index: number;
  onPress: () => void;
  onLayoutTop?: (top: number) => void;
}

export interface RunOutlineIconProps {
  line: Pick<RunOutlineLine, 'kind' | 'phase'>;
}

export interface FirstScroll {
  rowTop: number | null;
  viewHeight: number;
  contentHeight: number;
  isDone: boolean;
}

export interface RunOverProps {
  page: RunOverPage;
}

export interface RunOverPage {
  source: RunSource;
  title: string;
  message: string;
  hint?: string;
  icon?: ComponentType<IconProps>;
}

export interface RunNoticeProps {
  notes: SaveNote[];
  onClose: () => void;
}

export interface CountdownProps {
  leftMilliseconds: number;
  totalMilliseconds: number;
  isOvertime: boolean;
  pauseText: string | null;
}

export interface RunControlsProps {
  name: string;
  currentIndex: number;
  isPaused: boolean;
  onExtend: (addedSeconds: number) => void;
  onPause: () => void;
  onResume: () => void;
  onSkip: (event: GestureResponderEvent) => void;
  onStop: () => void;
}

export interface RefusedStepRead {
  deviceData: DeviceDataInterface;
  notedEntryIds: Set<string>;
  onRefusal: (event: RunListEvent) => void;
}
