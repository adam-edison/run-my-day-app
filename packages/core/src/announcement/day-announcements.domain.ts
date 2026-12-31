import type { DayOutlook } from '../routine-run/day-outlook.domain';
import type { RunListContext } from '../routine-run/run-list.domain';
import type { DueAnnouncement } from './announcement.domain';

export interface AnnouncedDay {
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

export type DayTextSources = Pick<
  RunListContext,
  'blockLists' | 'dayOutlook' | 'eventMemory' | 'deviceTimeZone' | 'background'
>;

export interface EmptyBlockStart extends DueAnnouncement {
  isAnnounced: boolean;
}

export interface FreeTimeEnd {
  endsAt: number | null;
  text: string;
}

export interface FreeTimeChange {
  outlook: DayOutlook;
  background: RunListContext['background'];
  hasNewStart: boolean;
}
