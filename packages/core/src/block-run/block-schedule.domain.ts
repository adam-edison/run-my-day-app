export interface BlockEvent {
  eventId: string;
  blockId: string;
  blockName: string;
  startsAt: number;
  endsAt: number;
}

interface UnmatchedEvent {
  eventId: string;
  title: string;
  startsAt: number;
}

export interface BlockSchedule {
  events: BlockEvent[];
  eventsOnNow: BlockEvent[];
  unmatchedOnNow: UnmatchedEvent[];
  nextStartsAt: number | null;
  nextChangeAt: number | null;
}

type ScheduledRunState = 'going' | 'finished' | 'cutOff';

export interface ScheduledRun {
  runId: string;
  eventId: string;
  blockId: string;
  endsAt: number;
  state: ScheduledRunState;
}

export type ScheduleChange =
  | { type: 'ended'; runId: string; endedAt: number }
  | { type: 'moved'; runId: string; endsAt: number }
  | { type: 'extended'; runId: string; endsAt: number }
  | { type: 'started'; event: BlockEvent };
