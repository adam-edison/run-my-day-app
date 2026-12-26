import { assertEvent, fromCallback } from 'xstate';

import {
  type DeleteTaskViewRequest,
  type RenameTaskViewRequest,
  taskViewNameSchema,
} from '../task-view/task-view.domain';
import { toViewsWithoutMissing } from './missing-task-view.helpers';
import type {
  TaskViewApiInterface,
  TaskViewPickerContext,
  TaskViewPickerEvent,
  TaskViewPickerPieceInput,
} from './task-view-picker.domain';

const renameNameEvents = { renameNameChanged: { actions: 'recordRenameName' } } as const;

const renameWindowEvents = {
  renameOpened: { actions: 'openRename' },
  renameClosed: { actions: 'closeRename' },
  renameLeft: { actions: ['keepRename', 'closeRename'] },
} as const;

const deleteWindowEvents = {
  deleteOpened: { actions: 'openDelete' },
  deleteClosed: { actions: 'closeDelete' },
} as const;

export const taskViewManageEvents = {
  ...renameNameEvents,
  ...renameWindowEvents,
  ...deleteWindowEvents,
} as const;

export const taskViewRenameRegion = {
  initial: 'idle',
  on: renameNameEvents,
  states: {
    idle: {
      on: {
        ...renameWindowEvents,
        renameRequested: [
          { guard: 'isRenameReady', target: 'renaming', actions: 'clearRenameProblem' },
          { actions: 'recordRenameProblem' },
        ],
      },
    },
    renaming: {
      invoke: { src: 'renameTaskView', input: toRenameInput },
      on: {
        viewRenamed: { target: 'idle', actions: 'recordRenamedView' },
        renameMissing: { target: 'idle', actions: ['recordRenameMissing', 'announceDraftChange'] },
        renameFailed: { target: 'idle', actions: 'recordRenameFailure' },
      },
    },
  },
} as const;

export const taskViewDeleteRegion = {
  initial: 'idle',
  states: {
    idle: {
      on: {
        ...deleteWindowEvents,
        deleteConfirmed: { guard: 'isDeleteOpen', target: 'deleting' },
      },
    },
    deleting: {
      invoke: { src: 'deleteTaskView', input: toDeleteInput },
      on: {
        viewDeleted: { target: 'idle', actions: ['recordDeletedView', 'announceDraftChange'] },
        deleteFailed: { target: 'idle', actions: 'recordDeleteFailure' },
      },
    },
  },
} as const;

export function toOpenedRename({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'renameOpened');
  const { taskViews, keptRename } = context;
  const view = taskViews.find(item => item.id === event.id);
  const keptName = keptRename?.viewId === event.id ? keptRename.name : null;
  return {
    renamingViewId: view?.id ?? null,
    renameName: keptName ?? view?.name ?? '',
    keptRename: null,
    renameProblem: null,
    hasRenameFailed: false,
    isRenamedViewMissing: false,
  };
}

export function toKeptRename({ context }: TaskViewPickerPieceInput) {
  const { renamingViewId, renameName } = context;
  return {
    keptRename: renamingViewId === null ? null : { viewId: renamingViewId, name: renameName },
  };
}

export function toRenameName({ event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'renameNameChanged');
  return { renameName: event.name };
}

export function isRenameReady({ context }: TaskViewPickerPieceInput): boolean {
  const { renamingViewId, isRenamedViewMissing, renameName } = context;
  const isNameValid = toRenameProblems(renameName).length === 0;
  return renamingViewId !== null && !isRenamedViewMissing && isNameValid;
}

export function toRenameProblem({ context }: TaskViewPickerPieceInput) {
  const [problem] = toRenameProblems(context.renameName);
  return { renameProblem: problem ?? null, hasRenameFailed: false };
}

export function toRenamedViews({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'viewRenamed');
  const { id, name } = event.view;
  const taskViews = context.taskViews.map(view => (view.id === id ? { ...view, name } : view));
  return { taskViews, renamingViewId: null, renameName: '' };
}

export function toRenameMissing({ context }: TaskViewPickerPieceInput) {
  const missing = toViewsWithoutMissing(context, context.renamingViewId);
  return { ...missing, isRenamedViewMissing: true };
}

export function toOpenedDelete({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'deleteOpened');
  const view = context.taskViews.find(item => item.id === event.id);
  return { deletingViewId: view?.id ?? null, hasDeleteFailed: false };
}

export function isDeleteOpen({ context }: TaskViewPickerPieceInput): boolean {
  return context.deletingViewId !== null;
}

export function isUnsavedViewDeleting({ context }: TaskViewPickerPieceInput): boolean {
  const { unsavedView, deletingViewId } = context;
  return deletingViewId !== null && unsavedView?.id === deletingViewId;
}

export function toDeletedViews({ context }: TaskViewPickerPieceInput) {
  const { deletingViewId, chosenViewId } = context;
  const taskViews = context.taskViews.filter(view => view.id !== deletingViewId);
  const unsavedOrders = context.unsavedOrders.filter(
    ({ request }) => request.id !== deletingViewId
  );
  const closed = { taskViews, unsavedOrders, deletingViewId: null, isDeletedElsewhere: false };
  if (chosenViewId !== deletingViewId) {
    return closed;
  }

  const cleared = { draft: null, openedQuery: null, openedOrder: [], unsavedView: null };
  return { ...closed, ...cleared, chosenViewId: null, orderQuestion: null };
}

export function createTaskViewRenameRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent, RenameTaskViewRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskViewRename(taskViewApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

export function createTaskViewDeleteRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent, DeleteTaskViewRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskViewDelete(taskViewApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

function toRenameProblems(name: string): string[] {
  const parsed = taskViewNameSchema.safeParse(name);
  const issues = parsed.success ? [] : parsed.error.issues;
  return issues.map(issue => issue.message).slice(0, 1);
}

function toRenameInput({ context }: { context: TaskViewPickerContext }): RenameTaskViewRequest {
  const { renamingViewId, renameName } = context;
  if (renamingViewId === null) {
    throw new Error('A task view rename started with no view to rename');
  }

  return { id: renamingViewId, name: renameName };
}

function toDeleteInput({ context }: { context: TaskViewPickerContext }): DeleteTaskViewRequest {
  const { deletingViewId } = context;
  if (deletingViewId === null) {
    throw new Error('A task view deletion started with no view to delete');
  }

  return { id: deletingViewId };
}

async function attemptTaskViewRename(
  taskViewApi: TaskViewApiInterface,
  request: RenameTaskViewRequest,
  signal: AbortSignal
): Promise<TaskViewPickerEvent> {
  try {
    const result = await taskViewApi.renameTaskView(request, signal);
    return result.type === 'saved'
      ? { type: 'viewRenamed', view: result.view }
      : { type: 'renameMissing' };
  } catch {
    return { type: 'renameFailed' };
  }
}

async function attemptTaskViewDelete(
  taskViewApi: TaskViewApiInterface,
  request: DeleteTaskViewRequest,
  signal: AbortSignal
): Promise<TaskViewPickerEvent> {
  try {
    await taskViewApi.deleteTaskView(request, signal);
    return { type: 'viewDeleted' };
  } catch {
    return { type: 'deleteFailed' };
  }
}
