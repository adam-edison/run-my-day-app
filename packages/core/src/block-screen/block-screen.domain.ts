import type { Block, BlockAnnouncements, BlockApiInterface } from '../block/block.domain';
import type { BlockEntryContent, BlockEntryDraft } from '../block-editor/block-editor.domain';
import type { CalendarEventsRead } from '../calendar/calendar.domain';
import type {
  DayAndTimeHistoryApiInterface,
  DayAndTimeVersion,
} from '../day-and-time/day-and-time.domain';
import type { CalendarEventsApiInterface } from '../day-timeline/day-timeline.domain';
import type { Label, LabelApiInterface } from '../label/label.domain';
import type { Routine } from '../routine/routine.domain';
import type { RoutineEditorApiInterface } from '../routine-editor/routine-editor.domain';
import type { SkippedTask, SkippedTaskApiInterface } from '../skipped-task/skipped-task.domain';
import type { Task } from '../task/task.domain';
import type { TaskApiInterface } from '../task-screen/task-screen.domain';
import type { TaskViewApiInterface } from '../task-view-picker/task-view-picker.domain';
import type { TaskView } from '../task-view/task-view.domain';

export interface BlockScreenApis {
  blockApi: Pick<BlockApiInterface, 'listBlocks'>;
  routineApi: Pick<RoutineEditorApiInterface, 'listRoutines'>;
  taskApi: Pick<TaskApiInterface, 'listTasks'>;
  taskViewApi: Pick<TaskViewApiInterface, 'listTaskViews'>;
  labelApi: Pick<LabelApiInterface, 'listLabels'>;
  taskListApi: SkippedTaskApiInterface;
  calendarApi: Pick<CalendarEventsApiInterface, 'findEvents'>;
  dayAndTimeApi: DayAndTimeHistoryApiInterface;
}

export interface BlockScreenLists {
  blocks: Block[];
  routines: Routine[];
  tasks: Task[];
  taskViews: TaskView[];
  labels: Label[];
  skippedTasks: SkippedTask[];
  calendarRead: CalendarEventsRead;
  dayAndTimeHistory: DayAndTimeVersion[];
}

export interface BlockScreenMoment extends BlockScreenLists {
  deviceTimeZone: string;
  now: string;
}

export interface BlockOutlook {
  nextText: string | null;
  daysRead: number | null;
  workText: string;
  lengthText: string | null;
  overMinutes: number;
}

export type PlannedBlock = Omit<Block, 'id' | 'createdAt' | keyof BlockAnnouncements>;

export type RoutineDraft = Extract<BlockEntryDraft, { routineId: string }>;

export type ViewDraft = Exclude<BlockEntryDraft, { routineId: string }>;

export interface BlockChoice {
  name: string;
  text: string;
  content: BlockEntryContent;
}

export interface BlockChoices {
  routines: BlockChoice[];
  views: BlockChoice[];
}

export interface BlockEntryRow {
  key: string;
  kind: 'routine' | 'view';
  name: string;
  text: string;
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
