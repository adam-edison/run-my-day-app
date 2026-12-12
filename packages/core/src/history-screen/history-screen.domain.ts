import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type {
  DayAndTimeHistory,
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Task } from '../task/task.domain';

export interface HistoryApiInterface {
  listActivityLog(signal: AbortSignal): Promise<ActivityEvent[]>;
}

export interface HistoryScreenApis {
  historyApi: HistoryApiInterface;
  taskApi: { listTasks(signal: AbortSignal): Promise<Task[]> };
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
}

type HistoryItemKind = 'task';

export interface HistoryEntry {
  id: string;
  time: string;
  title: string;
  kind: HistoryItemKind;
  change: string;
}

export interface HistoryDay {
  date: string;
  label: string;
  entries: HistoryEntry[];
}

export interface HistoryDaysInput {
  events: ActivityEvent[];
  tasks: Task[];
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface HistoryMoment {
  history: DayAndTimeHistory;
  today: string;
}

export type HistoryScreenPhase = 'loading' | 'loadFailed' | 'ready';

export interface HistoryScreenContext {
  events: ActivityEvent[];
  tasks: Task[];
  dayAndTimeHistory: DayAndTimeVersion[];
}

export type HistoryScreenEvent =
  | { type: 'refreshed' }
  | {
      type: 'loaded';
      events: ActivityEvent[];
      tasks: Task[];
      dayAndTimeHistory: DayAndTimeVersion[];
    }
  | { type: 'loadFailed' };

export interface HistoryScreenMachineTypes {
  context: HistoryScreenContext;
  events: HistoryScreenEvent;
}

export const initialHistoryScreenContext: HistoryScreenContext = {
  events: [],
  tasks: [],
  dayAndTimeHistory: [],
};
