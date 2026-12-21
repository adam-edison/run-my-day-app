import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type {
  DayAndTimeHistory,
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Routine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';

export type HistoryTaskEvent = Extract<ActivityEvent, { itemType: 'task' }>;

export type HistoryStepEvent = Exclude<
  Extract<ActivityEvent, { itemType: 'step' }>,
  { eventType: 'run' }
>;

export type HistoryLoopEvent = Extract<ActivityEvent, { eventType: 'loopEnded' }>;

export type HistoryCommentEvent = Extract<ActivityEvent, { itemType: 'comment' }>;

export type HistoryGroupEvent = Exclude<Extract<ActivityEvent, { itemType: 'group' }>, never>;

export interface HistoryStepValue {
  title: string;
  estimateSeconds: number;
  loopCount: number;
}

type HistoryChange<Value> = { old: Value | null; new: Value | null } | undefined;

type HistoryFormat<Value> = (value: Value | null) => HistoryValue;

export type HistoryFieldMaker = <Value>(
  label: string,
  change: HistoryChange<Value>,
  format: HistoryFormat<Value>
) => HistoryField[];

export interface HistoryApiInterface {
  listActivityLog(signal: AbortSignal): Promise<ActivityEvent[]>;
}

export interface HistoryScreenApis {
  historyApi: HistoryApiInterface;
  taskApi: { listTasks(signal: AbortSignal): Promise<Task[]> };
  routineApi: { listRoutines(signal: AbortSignal): Promise<Routine[]> };
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
}

type HistoryItemKind = 'routine' | 'task' | 'step' | 'group' | 'comment';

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
  group: 'Step group',
  comment: 'Comment',
};

export type HistoryValue = { type: 'text'; text: string } | { type: 'list'; items: string[] };

export type HistoryField =
  | { label: string; type: 'value'; value: HistoryValue }
  | { label: string; type: 'change'; before: HistoryValue; after: HistoryValue };

export interface HistoryEntryDetails {
  title: string;
  heading: string;
  fields: HistoryField[];
}

export interface HistoryEntry {
  id: string;
  time: string;
  title: string;
  kind: HistoryItemKind;
  routineName: string | null;
  change: string;
  details: HistoryEntryDetails;
}

export interface EventTitles {
  titles: Map<string, string>;
  relatedTitles: Map<string, Map<string, string>>;
}

export interface HistoryDetailsMoment {
  today: string;
  dayLabel: string;
  time: string;
  title: string;
  relatedTitles: Map<string, string>;
}

export interface HistoryDay {
  date: string;
  label: string;
  entries: HistoryEntry[];
}

export interface HistoryDaysInput {
  events: ActivityEvent[];
  tasks: Task[];
  routines: Routine[];
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
  filter: HistoryFilter;
}

export interface HistoryMoment {
  history: DayAndTimeHistory;
  today: string;
  doneStepCounts: Map<string, number>;
}

export interface HistoryScreenContext {
  events: ActivityEvent[];
  tasks: Task[];
  routines: Routine[];
  dayAndTimeHistory: DayAndTimeVersion[];
  filter: HistoryFilter;
  openEntryId: string | null;
  isEntryOpen: boolean;
}

export type HistoryScreenEvent =
  | { type: 'refreshed' }
  | { type: 'searched'; search: string }
  | { type: 'kindChosen'; kind: HistoryKindFilter }
  | { type: 'rangeChosen'; range: HistoryRange }
  | { type: 'entryOpened'; id: string }
  | { type: 'entryClosed' }
  | {
      type: 'loaded';
      events: ActivityEvent[];
      tasks: Task[];
      routines: Routine[];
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
  routines: [],
  dayAndTimeHistory: [],
  filter: { search: '', kind: 'all', range: 'last7Days' },
  openEntryId: null,
  isEntryOpen: false,
};
