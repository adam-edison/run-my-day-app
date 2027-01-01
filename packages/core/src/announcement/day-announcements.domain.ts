import type { DayOutlook } from '../routine-run/day-outlook.domain';
import type { RunListContext } from '../routine-run/run-list.domain';
import type { DueAnnouncement } from './announcement.domain';

export interface AnnouncedDay {
  isOpening: boolean;
  outlook: DayOutlook | null;
  isFree: boolean;
  blockRunIds: string[];
  blockStarts: DueAnnouncement[];
  freeTime: DueAnnouncement[];
}

export interface DayMoment {
  now: number;
  announcesFreeTime: boolean;
}

export type DayTextPart = string[] | (() => string[]);

export type DayTextSources = Pick<
  RunListContext,
  'blockLists' | 'dayOutlook' | 'eventMemory' | 'deviceTimeZone' | 'background'
>;

export interface EmptyBlockStart {
  key: string;
  text: string;
  isAnnounced: boolean;
}

export type OpenedDay = AnnouncedDay & { outlook: DayOutlook };

export interface FreeTimeEnd {
  endsAt: number | null;
  text: string;
}

export interface FreeTimeChange {
  outlook: DayOutlook;
  background: RunListContext['background'];
  hasNewStart: boolean;
}
