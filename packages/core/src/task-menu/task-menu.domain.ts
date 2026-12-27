import type { Completion } from '../task/completion-undo.domain';
import type { TaskChangeRequest } from '../task/task-change.domain';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import type { Due, Task } from '../task/task.domain';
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

export type TaskMenuChange =
  | { type: 'save'; fields: Pick<UpdateTaskRequest, 'due' | 'repeat' | 'status'> }
  | { type: 'nextDate' };

export interface TaskMenuUndo {
  taskId: string;
  completionId: string;
  completion: Completion;
}

export type TaskMenuNotice =
  | { type: 'dueMoved'; due: Due; undo: TaskMenuUndo | null }
  | { type: 'dateRemoved'; undo: TaskMenuUndo }
  | { type: 'archived'; undo: TaskMenuUndo }
  | { type: 'refused'; rejection: TaskEditorRejection }
  | { type: 'failed' };

export type UndoableNotice = TaskMenuNotice & { undo: TaskMenuUndo };

export type MoveToNextDateResult = { type: 'moved'; task: Task } | TaskEditorRefusal;

export interface TaskMenuApiInterface extends Pick<
  TaskEditorApiInterface,
  'saveTask' | 'undoCompletion'
> {
  moveToNextDate(request: TaskChangeRequest, signal: AbortSignal): Promise<MoveToNextDateResult>;
}

export interface TaskMenuEffects {
  createId(): string;
  refreshTasks(): void;
}

export interface TaskMenuRequest {
  task: Task;
  changeId: string;
  change: TaskMenuChange;
}

interface TaskMenuContext {
  task: Task | null;
  request: TaskMenuRequest | null;
  notice: TaskMenuNotice | null;
}

export type TaskMenuEvent =
  | { type: 'opened'; task: Task }
  | { type: 'closed' }
  | { type: 'changeChosen'; change: TaskMenuChange }
  | { type: 'undoPressed' }
  | { type: 'noticeClosed' }
  | { type: 'changed'; task: Task }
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
