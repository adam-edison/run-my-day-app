import { fromCallback } from 'xstate';

import { type TaskViewQuery, updateTaskViewRequestSchema } from '../task-view/task-view.domain';
import { hasUnfinishedCondition } from '../task-view-builder/finished-filter.helpers';
import { toDraftQuery } from './picked-tasks.helpers';
import type {
  TaskViewApiInterface,
  TaskViewPickerEvent,
  TaskViewPickerPieceInput,
  TaskViewSaveInput,
  TaskViewSaveProblem,
  TaskViewSaveRun,
} from './task-view-picker.domain';

const unfinishedFilterMessage = 'Choose a value for each filter.';

const savedViewSchema = updateTaskViewRequestSchema.omit({ id: true });

export function isNewViewReady({ context }: TaskViewPickerPieceInput): boolean {
  const query = toDraftQuery(context);
  return toSaveProblems(context.saveName, query).length === 0;
}

export function toNewViewProblems({ context }: TaskViewPickerPieceInput) {
  const query = toDraftQuery(context);
  return { saveProblems: toSaveProblems(context.saveName, query), hasSaveFailed: false };
}

export function toCreatedView({ context, event }: TaskViewPickerPieceInput) {
  const draft = toDraftQuery(context);
  const created = event.type === 'viewCreated' ? [event.view] : [];
  const chosenViewId = created[0]?.id ?? context.chosenViewId;
  return { taskViews: [...context.taskViews, ...created], chosenViewId, draft };
}

export function toSavedNewView({ context, event }: TaskViewPickerPieceInput) {
  const view = event.type === 'viewSaved' ? event.view : null;
  const taskViews = context.taskViews.map(item => (item.id === view?.id ? view : item));
  const openedQuery = view === null ? null : { filter: view.filter, sorts: view.sorts };
  return { taskViews, openedQuery, draft: null, saveName: '', isSaveOpen: false };
}

export function toNewViewInput({ context }: TaskViewPickerPieceInput): TaskViewSaveInput {
  return { name: context.saveName, query: toDraftQuery(context), viewId: null };
}

export function createTaskViewSaveRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent, TaskViewSaveInput>(({ input, sendBack }) => {
    const controller = new AbortController();
    const run = { taskViewApi, signal: controller.signal, sendBack };
    const answer = attemptTaskViewSave(run, input);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

function toSaveProblems(name: string, query: TaskViewQuery): TaskViewSaveProblem[] {
  if (hasUnfinishedCondition(query.filter)) {
    return [{ field: 'filter', message: unfinishedFilterMessage }];
  }

  const parsed = savedViewSchema.safeParse({ name, ...query });
  const issues = parsed.success ? [] : parsed.error.issues;
  const problems = issues.map(({ path, message }) => ({
    field: path[0] === 'name' ? ('name' as const) : ('filter' as const),
    message,
  }));
  return problems.slice(0, 1);
}

async function attemptTaskViewSave(
  run: TaskViewSaveRun,
  { name, query, viewId }: TaskViewSaveInput
): Promise<TaskViewPickerEvent> {
  try {
    const id = viewId ?? (await createTaskView(run, name));
    const request = { id, name, ...query };
    const view = await run.taskViewApi.updateTaskView(request, run.signal);
    return { type: 'viewSaved', view };
  } catch {
    return { type: 'saveFailed' };
  }
}

async function createTaskView(
  { taskViewApi, signal, sendBack }: TaskViewSaveRun,
  name: string
): Promise<string> {
  const view = await taskViewApi.createTaskView({ name }, signal);
  sendBack({ type: 'viewCreated', view });
  return view.id;
}
