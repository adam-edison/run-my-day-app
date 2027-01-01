import type { TaskChangeRequest } from '../task/task-change.domain';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import type { Due, Task } from '../task/task.domain';
import type { StepSplitPart } from '../task-editor/step-split.domain';
import type {
  TaskEditorApiInterface,
  TaskEditorRefusal,
  TaskEditorRejection,
} from '../task-editor/task-editor-api.domain';

export const taskMenuNoticeMilliseconds = 6000;

export type TaskMenuShortcut = 'today' | 'tomorrow' | 'nextWeek';

export const taskMenuShortcuts: TaskMenuShortcut[] = ['today', 'tomorrow', 'nextWeek'];

export interface TaskMenuDate {
  shortcut: TaskMenuShortcut;
  due: Due;
}

export interface TaskMenuChoices {
  canChangeDue: boolean;
  dates: TaskMenuDate[];
  hasNextDate: boolean;
  canRemoveDate: boolean;
}

export interface TaskMenuSplit {
  type: 'split';
  stepId: string;
  parts: StepSplitPart[];
}

export type TaskMenuChange =
  | { type: 'save'; fields: Pick<UpdateTaskRequest, 'due' | 'repeat' | 'status'> }
  | { type: 'nextDate' }
  | TaskMenuSplit;

export type TaskMenuNotice =
  | { type: 'dueMoved'; due: Due }
  | { type: 'dateRemoved' }
  | { type: 'archived' }
  | { type: 'split'; count: number }
  | { type: 'refused'; rejection: TaskEditorRejection }
  | { type: 'failed' };

export type MoveToNextDateResult = { type: 'moved'; task: Task } | TaskEditorRefusal;

export interface TaskMenuApiInterface extends Pick<
  TaskEditorApiInterface,
  'getTask' | 'saveTask' | 'undoCompletion'
> {
  moveToNextDate(request: TaskChangeRequest, signal: AbortSignal): Promise<MoveToNextDateResult>;
}

export interface TaskMenuEffects {
  createId(): string;
  refreshTasks(): void;
}

export interface TaskMenuTools {
  taskApi: TaskMenuApiInterface;
  createId: TaskMenuEffects['createId'];
}

export interface TaskMenuRequest {
  task: Task;
  changeId: string;
  change: TaskMenuChange;
}

export interface TaskMenuEntry {
  request: TaskMenuRequest;
  before: Task;
  after: Task;
}

interface TaskMenuContext {
  task: Task | null;
  request: TaskMenuRequest | null;
  undoEntries: TaskMenuEntry[];
  redoEntries: TaskMenuEntry[];
  notice: TaskMenuNotice | null;
}

export type TaskMenuEvent =
  | { type: 'opened'; task: Task }
  | { type: 'closed' }
  | { type: 'changeChosen'; change: TaskMenuChange }
  | { type: 'splitChosen'; task: Task; split: TaskMenuSplit }
  | { type: 'undoPressed' }
  | { type: 'redoPressed' }
  | { type: 'noticeClosed' }
  | { type: 'pageLeft' }
  | { type: 'changed'; before: Task; task: Task }
  | { type: 'undone' }
  | { type: 'refused'; rejection: TaskEditorRejection }
  | { type: 'failed' };

export interface TaskMenuMachineTypes {
  context: TaskMenuContext;
  events: TaskMenuEvent;
}

export interface TaskMenuPieceInput {
  context: TaskMenuContext;
  event: TaskMenuEvent;
}
