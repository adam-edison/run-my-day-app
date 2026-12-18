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

type HistoryItemKind = 'routine' | 'task' | 'step' | 'comment';

export type HistoryKindFilter = 'all' | 'routine' | 'step' | 'task' | 'metric';

export type HistoryRange = 'today' | 'last7Days' | 'last30Days' | 'allTime';

export interface HistoryFilter {
  search: string;
  kind: HistoryKindFilter;
  range: HistoryRange;
}

export const historyKindChoices: { value: HistoryKindFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'routine', label: 'Routines' },
  { value: 'step', label: 'Steps' },
  { value: 'task', label: 'Tasks' },
  { value: 'metric', label: 'Metrics' },
];

export const historyRangeChoices: { value: HistoryRange; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'last7Days', label: 'Last 7 days' },
  { value: 'last30Days', label: 'Last 30 days' },
  { value: 'allTime', label: 'All time' },
];

export const historyKindLabels: Record<HistoryItemKind, string> = {
  routine: 'Routine',
  task: 'Task',
  step: 'Step',
  comment: 'Comment',
};

export interface HistoryEntry {
  id: string;
  time: string;
  title: string;
  kind: HistoryItemKind;
  routineName: string | null;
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
  filter: HistoryFilter;
}

export interface HistoryMoment {
  history: DayAndTimeHistory;
  today: string;
  statusMoments: Set<string>;
  stepRunCounts: Map<string, number>;
}

export interface HistoryScreenContext {
  events: ActivityEvent[];
  tasks: Task[];
  dayAndTimeHistory: DayAndTimeVersion[];
  filter: HistoryFilter;
}

export type HistoryScreenEvent =
  | { type: 'refreshed' }
  | { type: 'searched'; search: string }
  | { type: 'kindChosen'; kind: HistoryKindFilter }
  | { type: 'rangeChosen'; range: HistoryRange }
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
  filter: { search: '', kind: 'all', range: 'last7Days' },
};
