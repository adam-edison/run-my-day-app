import type {
  DayAndTimeHistory,
  DayAndTimeVersion,
  DayOfTheWeek,
} from '../day-and-time/day-and-time.domain';
import type { Label } from '../label/label.domain';
import type { Due, Task } from '../task/task.domain';
import type { TaskView, TaskViewContext } from '../task-view/task-view.domain';
import type { TaskViewApiInterface } from '../task-view-picker/task-view-picker.domain';

export const planSpans = ['week', 'month', 'year'] as const;

export type PlanSpan = (typeof planSpans)[number];

export interface OpenTasks {
  tasks: Task[];
  routineTaskIds: string[];
  labels: Label[];
  dayAndTimeHistory: DayAndTimeVersion[];
  today: string;
}

export interface OpenTaskApiInterface {
  readOpenTasks(signal: AbortSignal): Promise<OpenTasks>;
}

export interface PlanClock {
  deviceTimeZone: string;
  now: string;
}

export interface TaskViewPlanRead extends OpenTasks {
  view: TaskView;
}

export interface TaskViewPlanInput extends TaskViewPlanRead, PlanClock {}

export interface PlanMoment extends TaskViewContext {
  history: DayAndTimeHistory;
  today: string;
  timeZone: string;
  dayStartsAt: string;
  firstDayOfWeek: DayOfTheWeek;
}

export interface PlanPlace {
  span: PlanSpan;
  move: number;
  chosenId: string | null;
}

export interface PlanRange {
  firstDay: string;
  lastDay: string;
}

export interface PlannedTask {
  day: string;
  task: Task;
}

export interface DayTasks {
  dayTasks: Task[];
  everyDay: Task[];
}

export type DueDayReader = (due: Due) => string;

export interface PlanSource {
  span: PlanSpan;
  move: number;
  view: TaskView;
  moment: PlanMoment;
  range: PlanRange;
  plannedTasks: PlannedTask[];
  anyDayTasks: Task[];
}

type PlanTimeTone = 'strong' | 'plain' | 'over';

export interface PlanCellName {
  id: string;
  name: string;
  title: string;
}

export interface PlanCellSource extends PlanCellName {
  detail: string | null;
  seconds: number | null;
  timeTone: PlanTimeTone;
  isDisabled: boolean;
}

export interface PlanRow {
  id: string;
  title: string;
  timesText: string | null;
  detail: string;
}

export interface PlanDay {
  date: string;
  name: string;
  dayOfMonth: number;
  timeText: string | null;
  isToday: boolean;
  rows: PlanRow[];
}

export interface PlanCell {
  id: string;
  name: string;
  label: string;
  timeText: string | null;
  timeTone: PlanTimeTone;
  shareOfBusiest: number;
  isToday: boolean;
  isDisabled: boolean;
  isChosen: boolean;
}

export interface PlanSection {
  title: string;
  rows: PlanRow[];
}

export type PlanContent =
  | { span: 'week'; days: PlanDay[] }
  | { span: 'month'; weekdays: string[]; cells: PlanCell[]; chosen: PlanSection }
  | { span: 'year'; cells: PlanCell[]; chosen: PlanSection };

export interface TaskViewPlanPage {
  title: string;
  canMoveBack: boolean;
  content: PlanContent;
  anyDay: PlanRow[];
}

export interface TaskViewPlanSource {
  viewId: string;
  taskViewApi: Pick<TaskViewApiInterface, 'listTaskViews'>;
  openTaskApi: OpenTaskApiInterface;
  readClock: () => PlanClock;
}

interface TaskViewPlanContext {
  read: TaskViewPlanRead | null;
  place: PlanPlace | null;
  isDeletedElsewhere: boolean;
}

export type TaskViewPlanEvent =
  | { type: 'refreshed' }
  | { type: 'loaded'; read: TaskViewPlanRead }
  | { type: 'missing' }
  | { type: 'loadFailed' }
  | { type: 'spanChosen'; span: PlanSpan }
  | { type: 'moved'; by: number }
  | { type: 'cellChosen'; id: string };

export interface TaskViewPlanMachineTypes {
  context: TaskViewPlanContext;
  events: TaskViewPlanEvent;
}

export type TaskViewPlanState =
  | { phase: 'loading' | 'loadFailed' | 'notFound' | 'deletedElsewhere' }
  | { phase: 'ready'; read: TaskViewPlanRead; place: PlanPlace };
