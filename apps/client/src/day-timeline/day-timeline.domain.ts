import type { DayPage, DayRow, HomeDay } from '@run-my-day/core/day-timeline';
import type { BackgroundStep } from '@run-my-day/core/routine-run';

import type { WaitingSheetProps } from '../routine-run/routine-run.domain';

export interface DayLoadMessageProps {
  hasFailed: boolean;
  onRetry: () => void;
}

export interface HomeCardsProps {
  day: HomeDay;
  isRunGoing: boolean;
}

export interface NowCardProps {
  title: string;
  detail: string;
  time?: string;
}

export interface NextCardProps {
  next: NonNullable<HomeDay['next']>;
}

export interface WholeDayProps {
  page: DayPage;
  isToday: boolean;
  onRetry: () => void;
  onMove: (days: number) => void;
}

export interface WholeDayRowProps {
  row: DayRow;
  index: number;
}

export type AlsoTodayStepsProps = Omit<WaitingSheetProps, 'isOpen' | 'onClose'>;

export interface AlsoTodayRowProps {
  step: BackgroundStep;
  now: number;
  index: number;
  onPress: () => void;
}

export interface DayArrowsProps {
  onMove: (days: number) => void;
}
