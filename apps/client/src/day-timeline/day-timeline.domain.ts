import type { DayPage, DayRow, HomeDay } from '@run-my-day/core/day-timeline';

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
  onMove: (days: number) => void;
}

export interface WholeDayRowProps {
  row: DayRow;
  index: number;
}

export interface DayArrowsProps {
  hasPreviousDay: boolean;
  hasNextDay: boolean;
  onMove: (days: number) => void;
}
