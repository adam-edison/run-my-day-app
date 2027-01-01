import type { EventTime } from '../block-run/block-schedule.domain';
import type { KeptBlock } from './event-memory.domain';
import type { LoggedRunEnd, LoggedRunStart } from './run-record.domain';

export type SleepPhase = 'unknown' | 'off' | 'on';

export interface SleepNow {
  times: EventTime[];
  phase: SleepPhase;
  onSince: number;
  endsAt: number;
  over: EventTime[];
}

export interface FollowedSleep {
  started: KeptBlock[];
  endedRunIds: string[];
  starts: LoggedRunStart[];
  ends: LoggedRunEnd[];
  isNewlyOn: boolean;
}
