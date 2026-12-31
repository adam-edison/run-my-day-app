import type { BlockPlay } from '../block-run/block-plan.domain';
import type { BlockEvent } from '../block-run/block-schedule.domain';
import type { BlockScreenLists } from '../block-screen/block-screen.domain';
import type { EventMemory } from './event-memory.domain';
import type { SavedRun } from './saved-run.domain';
import type { BlockMessage } from './run-list.domain';
import type { FollowedSleep } from './sleep-following.domain';

export interface CalendarMoment {
  lists: BlockScreenLists;
  deviceTimeZone: string;
  busyTaskIds: string[];
  openedAt: number;
  now: number;
}

export interface FollowedCalendar {
  endings: { runId: string; endedAt: number }[];
  startedRuns: SavedRun[];
  memory: EventMemory;
  messages: BlockMessage[];
  sleep: Pick<FollowedSleep, 'starts' | 'ends' | 'pausesRunsBefore'>;
}

export interface BlockStart {
  event: BlockEvent;
  play: BlockPlay;
  hasRun: boolean;
}

export interface StartedBlock {
  start: BlockStart;
  runId: string;
  startedRuns: SavedRun[];
  play: BlockPlay;
}
