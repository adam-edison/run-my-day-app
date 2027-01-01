import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type {
  DayAndTimeHistory,
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { Routine } from '../routine/routine.domain';
import type { Due, Task, TaskStatus } from '../task/task.domain';

export type HistoryRunEvent = Extract<ActivityEvent, { changes: { runId: string } }>;

export type HistoryStepRunEvent = Extract<ActivityEvent, { eventType: 'run' }>;

export type HistoryEntryEvent = Exclude<ActivityEvent, HistoryRunEvent>;

export type HistoryTaskEvent = Extract<HistoryEntryEvent, { itemType: 'task' }>;

export type HistoryStepEvent = Extract<HistoryEntryEvent, { itemType: 'step' }>;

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

export type HistoryRange = 'today' | 'last7Days' | 'last30Days' | 'allTime';

export interface HistoryFilter {
  search: string;
  range: HistoryRange;
}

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

interface HistoryStepPart {
  type: 'step';
  id: string;
  name: string;
  entry: HistoryEntry;
}

interface HistorySectionPart {
  type: 'section';
  id: string;
  name: string;
  change: string;
  isOpen: boolean;
  parts: HistoryRunPart[];
}

export type HistoryRunPart = HistoryStepPart | HistorySectionPart;

export interface HistoryRun {
  id: string;
  time: string;
  title: string;
  kind: 'routine' | 'block' | 'task' | 'step';
  change: string;
  isOpen: boolean;
  parts: HistoryRunPart[];
}

export interface HistoryRunRecord {
  first: HistoryRunEvent;
  state: 'complete' | 'stopped' | 'ended' | 'inProgress';
  endedAt: string | null;
  stepRuns: HistoryStepRunEvent[];
  taskChanges: HistoryTaskEvent[];
}

export interface HistoryCompletion {
  status: TaskStatus | 'extraCompletion';
  due: Due | null | undefined;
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
  completion: HistoryCompletion | null;
}

export interface HistoryDay {
  date: string;
  label: string;
  entries: (HistoryEntry | HistoryRun)[];
}

export type HistoryListItem =
  | { type: 'day'; id: string; label: string }
  | { type: 'entry'; id: string; entry: HistoryEntry; isStriped: boolean }
  | { type: 'run'; id: string; run: HistoryRun; isOpen: boolean; isStriped: boolean }
  | {
      type: 'part';
      id: string;
      part: HistoryRunPart;
      depth: number;
      isOpen: boolean;
      isStriped: boolean;
    };

export type HistoryRowItem = Exclude<HistoryListItem, { type: 'day' }>;

export interface HistoryPressedRows {
  filter: HistoryFilter;
  pressedIds: string[];
  pressedIdsInSearch: string[];
}

export interface HistoryLists {
  events: ActivityEvent[];
  tasks: Task[];
  routines: Routine[];
  dayAndTimeHistory: DayAndTimeVersion[];
}

export interface HistoryDaysInput extends HistoryLists {
  goingStepRuns: HistoryStepRunEvent[];
  deviceTimeZone: string;
  now: string;
  filter: HistoryFilter;
}

export interface HistoryMoment {
  history: DayAndTimeHistory;
  today: string;
  eventTitles: EventTitles;
  extraCompletionTimes: Set<string>;
}

export interface HistoryScreenContext extends HistoryLists {
  filter: HistoryFilter;
  pressedIds: string[];
  pressedIdsInSearch: string[];
  openEntryId: string | null;
  isEntryOpen: boolean;
}

export type HistoryScreenEvent =
  | { type: 'refreshed' }
  | { type: 'searched'; search: string }
  | { type: 'rangeChosen'; range: HistoryRange }
  | { type: 'rowPressed'; id: string }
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
  filter: { search: '', range: 'last7Days' },
  pressedIds: [],
  pressedIdsInSearch: [],
  openEntryId: null,
  isEntryOpen: false,
};
