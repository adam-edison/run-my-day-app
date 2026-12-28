import type { Block, BlockApiInterface } from '../block/block.domain';
import type { CalendarEventsRead } from '../calendar/calendar.domain';
import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type {
  CalendarEventsApiInterface,
  TimelineEvent,
} from '../day-timeline/day-timeline.domain';
import type { Routine } from '../routine/routine.domain';
import type { RoutineEditorApiInterface } from '../routine-editor/routine-editor.domain';
import type { Task } from '../task/task.domain';
import type { TaskApiInterface } from '../task-screen/task-screen.domain';
import type { TaskViewApiInterface } from '../task-view-picker/task-view-picker.domain';
import type { TaskView } from '../task-view/task-view.domain';

export interface BlockScreenApis {
  blockApi: Pick<BlockApiInterface, 'listBlocks'>;
  routineApi: Pick<RoutineEditorApiInterface, 'listRoutines'>;
  taskApi: Pick<TaskApiInterface, 'listTasks'>;
  taskViewApi: Pick<TaskViewApiInterface, 'listTaskViews'>;
  calendarApi: Pick<CalendarEventsApiInterface, 'findEvents'>;
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
}

export interface BlockScreenLists {
  blocks: Block[];
  routines: Routine[];
  tasks: Task[];
  taskViews: TaskView[];
  calendarRead: CalendarEventsRead;
  dayAndTimeHistory: DayAndTimeVersion[];
}

export interface BlockScreenMoment extends BlockScreenLists {
  deviceTimeZone: string;
  now: string;
}

export type EventTimes = Pick<TimelineEvent, 'title' | 'startsAt' | 'endsAt'>;

export interface BlockOutlook {
  nextText: string | null;
  workText: string;
  lengthText: string | null;
  overMinutes: number;
}

interface BlockScreenContext {
  lists: BlockScreenLists | null;
}

export type BlockScreenEvent =
  { type: 'refreshed' } | { type: 'loaded'; lists: BlockScreenLists } | { type: 'loadFailed' };

export interface BlockScreenMachineTypes {
  context: BlockScreenContext;
  events: BlockScreenEvent;
}
