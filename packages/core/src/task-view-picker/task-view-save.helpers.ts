import { fromCallback } from 'xstate';

import { type TaskViewQuery, updateTaskViewRequestSchema } from '../task-view/task-view.domain';
import { hasUnfinishedCondition } from '../task-view-builder/finished-filter.helpers';
import type {
  TaskViewApiInterface,
  TaskViewPickerEvent,
  TaskViewSaveInput,
  TaskViewSaveProblem,
  TaskViewSaveRun,
} from './task-view-picker.domain';

const unfinishedFilterMessage = 'Choose a value for each filter.';

const savedViewSchema = updateTaskViewRequestSchema.omit({ id: true });

export function toSaveProblems(name: string, query: TaskViewQuery): TaskViewSaveProblem[] {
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

export function createTaskViewSaveRequest(taskViewApi: TaskViewApiInterface) {
  return fromCallback<TaskViewPickerEvent, TaskViewSaveInput>(({ input, sendBack }) => {
    const controller = new AbortController();
    const run = { taskViewApi, signal: controller.signal, sendBack };
    const answer = attemptTaskViewSave(run, input);
    void answer.then(sendBack);

    return () => controller.abort();
  });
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
