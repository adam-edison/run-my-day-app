import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type {
  DayAndTimeHistory,
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Routine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';

export type HistoryTaskEvent = Exclude<
  Extract<ActivityEvent, { itemType: 'task' }>,
  { eventType: 'runStarted' | 'runEnded' }
>;

export type HistoryStepOfRunEvent = Extract<
  ActivityEvent,
  { itemType: 'step'; eventType: 'runStarted' | 'run' | 'paused' | 'resumed' | 'extended' }
>;

export type HistoryStepEvent = Exclude<
  Extract<ActivityEvent, { itemType: 'step' }>,
  HistoryStepOfRunEvent
>;

export type HistoryLoopEvent = Extract<ActivityEvent, { eventType: 'loopEnded' }>;

export type HistoryCommentEvent = Extract<ActivityEvent, { itemType: 'comment' }>;

export type HistoryGroupEvent = Extract<ActivityEvent, { itemType: 'group' }>;

export type HistoryLabelEvent = Extract<ActivityEvent, { itemType: 'category' | 'tag' }>;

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

type HistoryItemKind =
  'routine' | 'block' | 'task' | 'step' | 'group' | 'comment' | 'category' | 'tag';

export type HistoryKindFilter = 'all' | 'routine' | 'block' | 'step' | 'task' | 'metric';

export type HistoryRange = 'today' | 'last7Days' | 'last30Days' | 'allTime';

export interface HistoryFilter {
  search: string;
  kind: HistoryKindFilter;
  range: HistoryRange;
}

export const historyKindChoices: { value: HistoryKindFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'routine', label: 'Routines' },
  { value: 'block', label: 'Blocks' },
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
  block: 'Block',
  task: 'Task',
  step: 'Step',
  group: 'Step group',
  comment: 'Comment',
  category: 'Category',
  tag: 'Tag',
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
  change: string;
  details: HistoryEntryDetails;
}

export interface EventTitles {
  titles: Map<string, string>;
  relatedTitles: Map<string, Map<string, string>>;
}

export interface HistoryRunFacts {
  startedText: string | null;
  doneStepCount: number;
}

export interface HistoryDetailsMoment {
  today: string;
  dayLabel: string;
  time: string;
  title: string;
  relatedTitles: Map<string, string>;
  runFacts: HistoryRunFacts;
}

export interface HistorySearchTexts {
  kind: HistoryItemKind;
  texts: string[];
}

export interface HistoryDay {
  date: string;
  label: string;
  entries: HistoryEntry[];
}

export type HistoryListItem =
  | { type: 'day'; id: string; label: string }
  | { type: 'entry'; id: string; entry: HistoryEntry; isStriped: boolean };

export interface HistoryLists {
  events: ActivityEvent[];
  tasks: Task[];
  routines: Routine[];
  dayAndTimeHistory: DayAndTimeVersion[];
}

export interface HistoryDaysInput extends HistoryLists {
  deviceTimeZone: string;
  now: string;
  filter: HistoryFilter;
}

export interface HistoryMoment {
  history: DayAndTimeHistory;
  today: string;
  runStarts: Map<string, string>;
  doneStepCounts: Map<string, number>;
}

export interface HistoryScreenContext extends HistoryLists {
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
  | ({ type: 'loaded' } & HistoryLists)
  | { type: 'loadFailed' };

export interface HistoryScreenMachineTypes {
  context: HistoryScreenContext;
  events: HistoryScreenEvent;
}

export const emptyHistoryLists: HistoryLists = {
  events: [],
  tasks: [],
  routines: [],
  dayAndTimeHistory: [],
};

export const initialHistoryScreenContext: Omit<HistoryScreenContext, keyof HistoryLists> = {
  filter: { search: '', kind: 'all', range: 'last7Days' },
  openEntryId: null,
  isEntryOpen: false,
};
