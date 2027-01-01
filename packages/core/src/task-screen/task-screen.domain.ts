import type { DayAndTimeHistory, DayAndTimeVersion } from '../day-and-time/day-and-time.domain';
import type { SkippedTask } from '../skipped-task/skipped-task.domain';
import type { DueStatus, Task } from '../task/task.domain';
import type { TaskCreateApiInterface } from '../task/task-create.domain';
import type {
  ManualOrderRequest,
  OrderedTaskViewQuery,
  PlacedTask,
  TaskView,
  TaskViewLimit,
} from '../task-view/task-view.domain';
import type { LimitUse } from '../task-view/task-view-limit.domain';

export const taskListPageSize = 100;

export interface TaskApiInterface extends TaskCreateApiInterface {
  listTasks(signal: AbortSignal): Promise<Task[]>;
}

export interface TaskListApiInterface {
  readTaskList(
    query: TaskListQuery,
    range: TaskListRange,
    signal: AbortSignal
  ): Promise<TaskListPage>;
  listPlacedTasks(query: TaskListQuery, signal: AbortSignal): Promise<PlacedTask[]>;
  listJoinRequests(manualViews: TaskView[], signal: AbortSignal): Promise<ManualOrderRequest[]>;
  listTaskTitles(signal: AbortSignal): Promise<TaskTitle[]>;
}

export type CountedTaskView = Pick<TaskView, 'id' | 'filter'> &
  Partial<Pick<TaskView, 'sorts' | 'manualOrder' | 'limit'>>;

export interface TaskListQuery {
  view: (OrderedTaskViewQuery & { id?: string | null }) | null;
  search: string;
  areDoneAndCanceledShown: boolean;
  countedViews: CountedTaskView[];
}

export interface TaskListRange {
  start: number;
  end: number;
}

export interface TaskListCounts {
  savedCount: number;
  allTasksCount: number;
  queriedCount: number;
  matchCount: number;
  tooLongCount: number;
  withinCount: number;
  afterLimitCount: number;
  notDueCount: number;
  viewCounts: Record<string, number>;
  fittingLimit: TaskViewLimit | null;
  limitUse: LimitUse | null;
}

export interface TaskListPage extends TaskListCounts {
  tasks: Task[];
  skippedTasks: SkippedTask[];
  dayAndTimeHistory: DayAndTimeVersion[];
  today: string;
}

export const emptyTaskListPage: TaskListPage = {
  savedCount: 0,
  allTasksCount: 0,
  queriedCount: 0,
  matchCount: 0,
  tooLongCount: 0,
  withinCount: 0,
  afterLimitCount: 0,
  notDueCount: 0,
  viewCounts: {},
  fittingLimit: null,
  limitUse: null,
  tasks: [],
  skippedTasks: [],
  dayAndTimeHistory: [],
  today: '',
};

export type TaskTitle = Pick<Task, 'id' | 'title'>;

export interface TaskListItem extends Task {
  dueStatus: DueStatus | null;
  dueText: string | null;
  skipText: string | null;
}

export interface TaskListItemsInput {
  tasks: Task[];
  skippedTasks: SkippedTask[];
  dayAndTimeHistory: DayAndTimeVersion[];
  deviceTimeZone: string;
  now: string;
}

export interface TaskListMoment {
  history: DayAndTimeHistory;
  now: string;
  today: string;
  dayStartsAt: string;
}

type TaskScreenPhase = 'loading' | 'loadFailed' | 'ready';

export interface TaskScreenContext {
  query: TaskListQuery;
  rowCount: number;
  page: TaskListPage | null;
}

export interface TaskScreenState {
  phase: TaskScreenPhase;
  page: TaskListPage | null;
}

export type TaskScreenEvent =
  | { type: 'queried'; query: TaskListQuery }
  | { type: 'refreshed' }
  | { type: 'moreRequested' }
  | { type: 'rowRevealed'; index: number }
  | { type: 'loaded'; page: TaskListPage }
  | { type: 'moreLoaded'; page: TaskListPage }
  | { type: 'loadFailed' };

export interface TaskScreenMachineTypes {
  context: TaskScreenContext;
  events: TaskScreenEvent;
}

export interface TaskScreenPieceInput {
  context: TaskScreenContext;
  event: TaskScreenEvent;
}

export interface TaskListLoad {
  query: TaskListQuery;
  range: TaskListRange;
  answerType: 'loaded' | 'moreLoaded';
}

export const initialTaskScreenContext: TaskScreenContext = {
  query: { view: null, search: '', areDoneAndCanceledShown: false, countedViews: [] },
  rowCount: taskListPageSize,
  page: null,
};
