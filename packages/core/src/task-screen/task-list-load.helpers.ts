import { assertEvent, fromCallback, type SnapshotFrom } from 'xstate';

import {
  emptyTaskListPage,
  type TaskListApiInterface,
  type TaskListLoad,
  taskListPageSize,
  type TaskListQuery,
  type TaskScreenContext,
  type TaskScreenEvent,
  type TaskScreenPieceInput,
  type TaskScreenState,
  type TaskListCounts,
} from './task-screen.domain';
import type { createTaskScreenMachine } from './task-screen.machine';

export function toQueriedContext({ context, event }: TaskScreenPieceInput) {
  assertEvent(event, 'queried');
  const isSameList = toListText(context.query) === toListText(event.query);
  return { query: event.query, rowCount: isSameList ? context.rowCount : taskListPageSize };
}

export function toRevealedContext({ context, event }: TaskScreenPieceInput) {
  assertEvent(event, 'rowRevealed');
  const { rowCount } = toQueriedContext({ context, event: { ...event, type: 'queried' } });
  const neededPages = Math.ceil((event.index + 1) / taskListPageSize);
  return { query: event.query, rowCount: Math.max(rowCount, neededPages * taskListPageSize) };
}

export function toLoadedContext({ context, event }: TaskScreenPieceInput) {
  assertEvent(event, ['loaded', 'moreLoaded']);
  const earlierTasks = event.type === 'moreLoaded' ? (context.page?.tasks ?? []) : [];
  return { page: { ...event.page, tasks: [...earlierTasks, ...event.page.tasks] } };
}

export function toLongerRowCount({ context }: TaskScreenPieceInput) {
  return { rowCount: toLoadedCount(context) + taskListPageSize };
}

export function hasMoreTasks({ context }: TaskScreenPieceInput): boolean {
  return toLoadedCount(context) < toListedCount(context.page ?? emptyTaskListPage);
}

export function toListedCount(counts: TaskListCounts): number {
  const { tooLongCount, withinCount, afterLimitCount, notDueCount } = counts;
  return tooLongCount + withinCount + afterLimitCount + notDueCount;
}

export function toListLoad({ context }: { context: TaskScreenContext }): TaskListLoad {
  const range = { start: 0, end: context.rowCount };
  return { query: context.query, range, answerType: 'loaded' };
}

export function toMoreLoad({ context }: { context: TaskScreenContext }): TaskListLoad {
  const range = { start: toLoadedCount(context), end: context.rowCount };
  return { query: context.query, range, answerType: 'moreLoaded' };
}

export function toTaskScreenState(
  snapshot: SnapshotFrom<ReturnType<typeof createTaskScreenMachine>>
): TaskScreenState {
  const { page } = snapshot.context;

  if (snapshot.matches('loadFailed')) {
    return { phase: 'loadFailed', page };
  }

  const isLoading = snapshot.matches('waiting') || snapshot.matches('loading');
  return { phase: isLoading ? 'loading' : 'ready', page };
}

export function createTaskListLoadRequest(taskListApi: TaskListApiInterface) {
  return fromCallback<TaskScreenEvent, TaskListLoad>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptTaskListLoad(taskListApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptTaskListLoad(
  taskListApi: TaskListApiInterface,
  { query, range, answerType }: TaskListLoad,
  signal: AbortSignal
): Promise<TaskScreenEvent> {
  try {
    const page = await taskListApi.readTaskList(query, range, signal);
    return { type: answerType, page };
  } catch {
    return { type: 'loadFailed' };
  }
}

function toLoadedCount({ page }: TaskScreenContext): number {
  return page?.tasks.length ?? 0;
}

function toListText({ view, search, areDoneAndCanceledShown }: TaskListQuery): string {
  return JSON.stringify([view?.filter, view?.sorts, view?.limit, search, areDoneAndCanceledShown]);
}
