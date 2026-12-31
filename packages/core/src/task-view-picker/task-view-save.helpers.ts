import { assertEvent, fromCallback } from 'xstate';

import {
  type CreateTaskViewRequest,
  createTaskViewRequestSchema,
} from '../task-view/task-view.domain';
import { hasUnfinishedCondition } from '../task-view-builder/finished-filter.helpers';
import { toDraftQuery, toManualOrder, toQueryOfView } from './picked-tasks.helpers';
import type {
  TaskViewApiInterface,
  TaskViewPickerEvent,
  TaskViewPickerPieceInput,
  TaskViewSaveProblem,
} from './task-view-picker.domain';

const unfinishedFilterMessage = 'Choose a value for each filter.';

export const taskViewSaveWindowEvents = {
  saveOpened: { actions: 'openSave' },
  saveClosed: { actions: 'closeSave' },
  saveNameChanged: { actions: 'recordSaveName' },
} as const;

export const taskViewCreateRegion = {
  initial: 'idle',
  on: taskViewSaveWindowEvents,
  states: {
    idle: {
      on: {
        saveRequested: [
          { guard: 'isNewViewReady', target: 'creating', actions: 'clearSaveProblems' },
          { actions: 'recordNewViewProblems' },
        ],
      },
    },
    creating: {
      invoke: { src: 'saveTaskView', input: toNewViewInput },
      on: {
        viewCreated: { target: 'idle', actions: 'recordCreatedView' },
        saveFailed: { target: 'idle', actions: 'recordSaveFailure' },
      },
    },
  },
} as const;

export function isNewViewReady(input: TaskViewPickerPieceInput): boolean {
  const request = toNewViewInput(input);
  return toSaveProblems(request).length === 0;
}

export function toNewViewProblems(input: TaskViewPickerPieceInput) {
  const request = toNewViewInput(input);
  return { saveProblems: toSaveProblems(request), hasSaveFailed: false };
}

export function toCreatedView({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'viewCreated');
  const { view } = event;
  return {
    taskViews: [...context.taskViews, view],
    chosenViewId: view.id,
    draft: null,
    openedQuery: toQueryOfView(view),
    openedOrder: view.manualOrder,
    keptOrder: [],
    saveName: '',
    isSaveOpen: false,
    isDeletedElsewhere: false,
  };
}

export function createTaskViewSaveRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent, CreateTaskViewRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskViewSave(taskViewApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

function toNewViewInput({
  context,
}: Pick<TaskViewPickerPieceInput, 'context'>): CreateTaskViewRequest {
  const { filter, sorts, limit = null } = toDraftQuery(context);
  const manualOrder = toManualOrder(context);
  return { name: context.saveName, filter, sorts, limit, manualOrder };
}

function toSaveProblems(request: CreateTaskViewRequest): TaskViewSaveProblem[] {
  if (hasUnfinishedCondition(request.filter)) {
    return [{ field: 'filter', message: unfinishedFilterMessage }];
  }

  const parsed = createTaskViewRequestSchema.safeParse(request);
  const issues = parsed.success ? [] : parsed.error.issues;
  const problems = issues.map(({ path, message }) => ({
    field: path[0] === 'name' ? ('name' as const) : ('filter' as const),
    message,
  }));
  return problems.slice(0, 1);
}

async function attemptTaskViewSave(
  taskViewApi: TaskViewApiInterface,
  request: CreateTaskViewRequest,
  signal: AbortSignal
): Promise<TaskViewPickerEvent> {
  try {
    const view = await taskViewApi.createTaskView(request, signal);
    return { type: 'viewCreated', view };
  } catch {
    return { type: 'saveFailed' };
  }
}
