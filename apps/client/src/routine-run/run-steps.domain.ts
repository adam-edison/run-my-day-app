import type { RoutineRunState, RunOutlineLine } from '@run-my-day/core/routine-run';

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
