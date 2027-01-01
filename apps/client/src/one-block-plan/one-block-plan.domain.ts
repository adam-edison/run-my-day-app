import type {
  OneBlockDay,
  OneBlockStart,
  PlanViewMoment,
  PlanViewRow,
} from '@run-my-day/core/plan-view';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

export interface OneBlockPlanScreenProps {
  blockId: string;
}

export interface OneBlockPlanProps extends OneBlockPlanScreenProps {
  name: string;
  moment: PlanViewMoment;
}

export interface OneBlockPlanMessageProps {
  phase: 'loading' | 'loadFailed' | 'notFound' | 'neverRead';
  onRetry: () => void;
}

export interface OneBlockDayItemProps {
  day: OneBlockDay;
}

export interface StartLineProps {
  start: OneBlockStart;
  style: StyleProp<ViewStyle>;
  timeStyle?: StyleProp<TextStyle>;
}

export interface PlannedRowLinkProps {
  row: PlanViewRow;
  style: StyleProp<ViewStyle>;
  titleStyle: StyleProp<TextStyle>;
}

export type OneBlockItem =
  | { type: 'day'; key: string; day: OneBlockDay }
  | { type: 'heading'; key: string; label: string }
  | { type: 'start'; key: string; start: OneBlockStart; isStriped: boolean }
  | { type: 'row'; key: string; row: PlanViewRow; isStriped: boolean }
  | { type: 'noStart'; key: string; text: string };
