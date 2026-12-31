import type { EventTime } from '../block-run/block-schedule.domain';
import type { KeptBlock } from './event-memory.domain';
import type { LoggedRunEnd, LoggedRunStart } from './run-record.domain';

export type SleepPhase = 'unknown' | 'off' | 'on';

export interface SleepNow {
  times: EventTime[];
  phase: SleepPhase;
  endsAt: number;
}

export interface FollowedSleep {
  started: KeptBlock[];
  endedRunIds: string[];
  starts: LoggedRunStart[];
  ends: LoggedRunEnd[];
  pausesRunsBefore: number | null;
}
