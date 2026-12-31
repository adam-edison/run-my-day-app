import { assertEvent, assign, fromCallback, setup, type SnapshotFrom } from 'xstate';

import { toFittingSpan } from './fitting-span.helpers';
import type {
  TaskViewPlanEvent,
  TaskViewPlanMachineTypes,
  TaskViewPlanSource,
  TaskViewPlanState,
} from './task-view-plan.domain';

export function createTaskViewPlanMachine(source: TaskViewPlanSource) {
  return setup({
    types: {} as TaskViewPlanMachineTypes,
    actors: { loadPlan: createPlanLoadRequest(source) },
    actions: {
      recordRead: assign(({ context, event }) => {
        assertEvent(event, 'loaded');
        const { read } = event;
        const span = context.place?.span ?? toFittingSpan({ ...read, ...source.readClock() });
        const place = context.place ?? { span, move: 0, chosenId: null };
        return { read, place, isDeletedElsewhere: false };
      }),
      recordMissing: assign(({ context }) => ({
        read: null,
        isDeletedElsewhere: context.isDeletedElsewhere || context.read !== null,
      })),
      chooseSpan: assign(({ event }) => {
        assertEvent(event, 'spanChosen');
        return { place: { span: event.span, move: 0, chosenId: null } };
      }),
      move: assign(({ context, event }) => {
        assertEvent(event, 'moved');
        const { place } = context;
        const move = Math.max(0, (place?.move ?? 0) + event.by);
        return { place: place && { ...place, move, chosenId: null } };
      }),
      chooseCell: assign(({ context, event }) => {
        assertEvent(event, 'cellChosen');
        return { place: context.place && { ...context.place, chosenId: event.id } };
      }),
    },
  }).createMachine({
    context: { read: null, place: null, isDeletedElsewhere: false },
    initial: 'loading',
    on: {
      refreshed: { target: '.loading', reenter: true },
      spanChosen: { actions: 'chooseSpan' },
      moved: { actions: 'move' },
      cellChosen: { actions: 'chooseCell' },
    },
    states: {
      loading: {
        invoke: { src: 'loadPlan' },
        on: {
          loaded: { target: 'ready', actions: 'recordRead' },
          missing: { target: 'missing', actions: 'recordMissing' },
          loadFailed: 'loadFailed',
        },
      },
      missing: {},
      loadFailed: {},
      ready: {},
    },
  });
}

export function toTaskViewPlanState(
  snapshot: SnapshotFrom<ReturnType<typeof createTaskViewPlanMachine>>
): TaskViewPlanState {
  const { read, place, isDeletedElsewhere } = snapshot.context;

  if (snapshot.matches('loadFailed')) {
    return { phase: 'loadFailed' };
  }

  if (isDeletedElsewhere) {
    return { phase: 'deletedElsewhere' };
  }

  if (snapshot.matches('missing')) {
    return { phase: 'notFound' };
  }

  return read === null || place === null ? { phase: 'loading' } : { phase: 'ready', read, place };
}

function createPlanLoadRequest(source: TaskViewPlanSource) {
  return fromCallback<TaskViewPlanEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptPlanLoad(source, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptPlanLoad(
  { viewId, taskViewApi, openTaskApi }: TaskViewPlanSource,
  signal: AbortSignal
): Promise<TaskViewPlanEvent> {
  try {
    const views = await taskViewApi.listTaskViews(signal);
    const view = views.find(({ id }) => id === viewId);

    if (view === undefined) {
      return { type: 'missing' };
    }

    const openTasks = await openTaskApi.readOpenTasks(signal);
    return { type: 'loaded', read: { ...openTasks, view } };
  } catch {
    return { type: 'loadFailed' };
  }
}
