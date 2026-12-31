import type { BlockEvent } from '../block-run/block-schedule.domain';

interface LaterEvent {
  title: string;
  date: string;
  startsAt: number;
  startText: string;
}

export interface DayOutlook {
  today: string;
  timeZone: string;
  isReserved: boolean;
  blocksOnNow: BlockEvent[];
  laterEvents: LaterEvent[];
}
