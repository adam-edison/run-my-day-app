import { assertEvent, fromCallback } from 'xstate';

import { toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import { toSortedJson } from '../task/sorted-json.helpers';
import type {
  RoutineRunApis,
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunEvent,
  RoutineRunPieceInput,
} from './routine-run.domain';
import { isRunGoing } from './run-going.helpers';
import { listOpenViews, toJoinedPlaces, toReplannedContents } from './run-places.helpers';
import type { RunView } from './saved-run.domain';
import { isRunWaiting } from './saved-run.helpers';

const changedTasks = {
  tasksChanged: { guard: 'hasOpenView', target: 'loading', reenter: true },
} as const;

export const joiningState = {
  initial: 'starting',
  states: {
    starting: {
      always: [{ guard: 'isRestoredWithView', target: 'loading' }, { target: 'idle' }],
    },
    idle: { on: changedTasks },
    loading: {
      invoke: { src: 'loadViewTasks', input: toOpenViews },
      on: {
        ...changedTasks,
        viewTasksLoaded: [
          { guard: 'isPlanKept', target: 'idle' },
          { guard: isRunGoing, target: 'idle', actions: ['joinTasks', 'saveRun'] },
          { target: 'idle' },
        ],
        viewTasksFailed: 'idle',
      },
    },
  },
} as const;

export function createJoiningGuards(clock: RoutineRunClock) {
  return {
    hasOpenView: ({ context }: RoutineRunPieceInput) => listOpenViews(context).length > 0,
    isRestoredWithView: ({ context }: RoutineRunPieceInput) =>
      context.isRestored && listOpenViews(context).length > 0,
    isPlanKept: (input: RoutineRunPieceInput) => {
      const { places, steps } = input.context;
      const joined = { steps, ...toJoinedContents(input, clock) };
      const known = toSortedJson({ places, steps });
      return toSortedJson({ places: joined.places, steps: joined.steps }) === known;
    },
  };
}

export function withViewsPlanned<Contents extends Partial<RoutineRunContext>>(
  context: RoutineRunContext,
  contents: Contents
) {
  const changed = { ...context, ...contents };
  return { ...contents, ...toReplannedContents(changed, changed.currentIndex) };
}

export function createJoiningContents(clock: RoutineRunClock) {
  return {
    tasksJoined: (input: RoutineRunPieceInput) => toJoinedContents(input, clock),
  };
}

export function createViewTasksRequest({ routineApi, dayAndTimeApi }: RoutineRunApis) {
  return fromCallback<RoutineRunEvent, RunView[]>(({ input, sendBack }) => {
    const controller = new AbortController();
    const { signal } = controller;
    const loading = Promise.all([
      routineApi.listViewTasks(input, signal),
      dayAndTimeApi.listDayAndTimeHistory(signal),
    ]);
    void loading.then(
      ([views, dayAndTimeHistory]) =>
        sendBack({ type: 'viewTasksLoaded', views, dayAndTimeHistory }),
      () => sendBack({ type: 'viewTasksFailed' })
    );

    return () => controller.abort();
  });
}

function toJoinedContents({ context, event }: RoutineRunPieceInput, clock: RoutineRunClock) {
  assertEvent(event, 'viewTasksLoaded');
  const now = clock.now();
  const history = toDayAndTimeHistory(event.dayAndTimeHistory, context.deviceTimeZone);
  const isWaiting = isRunWaiting(context);
  const startedCount = context.currentIndex + 1;
  const moment = { startedCount, history, now: now.toISOString() };
  const places = toJoinedPlaces(context, event.views, moment);
  const joined = { places, ...toReplannedContents({ ...context, places }, startedCount) };
  return isWaiting
    ? { ...joined, currentStartedAt: now.getTime(), pausedMilliseconds: 0, extendedMilliseconds: 0 }
    : joined;
}

function toOpenViews({ context }: { context: RoutineRunContext }): RunView[] {
  return listOpenViews(context);
}
