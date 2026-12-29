import { assertEvent, assign, enqueueActions, setup } from 'xstate';

import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { createRoutineRunMachine } from './routine-run.machine';
import type { RunListMachineTypes } from './run-list.domain';
import {
  isOccupied,
  isPlainPaused,
  isRunChanged,
  isSettled,
  isStarting,
  listRequestedRun,
  toChangedRuns,
  toRunsInPauseOrder,
  toStartedRuns,
} from './run-list-changes.helpers';
import { listBusyTaskIds } from './run-list-background.helpers';
import { emptyEventMemory } from './event-memory.helpers';
import { createBlockListsRead, createSavedRunsRead } from './run-list-requests.helpers';
import { isGoing, listShownRun, toWaitingRuns } from './run-list-state.helpers';

const SNAPSHOT_EVENT = 'xstate.snapshot.';

export const emptyRunList = {
  runs: [],
  startingRun: null,
  request: null,
  message: null,
  background: [],
  blockLists: null,
  eventMemory: emptyEventMemory,
  nextBlock: null,
  blockMessages: [],
};

const shownRunCommands = [
  'retried',
  'doneConfirmed',
  'stepSkipped',
  'taskSkipped',
  'paused',
  'resumed',
  'extended',
  'stopConfirmed',
] as const;

export function createRunListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return setup({
    types: {} as RunListMachineTypes,
    actors: {
      readSavedRuns: createSavedRunsRead(apis.runStore),
      readBlockLists: createBlockListsRead(apis.blockApis),
      routineRun: createRoutineRunMachine(apis, clock),
    },
    guards: {
      isRunListed: input => listRequestedRun(input).length > 0,
      isStarting,
      isOccupied,
      isRoutineOpened: ({ event }) => event.type === 'runOpened' && event.source.type === 'routine',
      isFromStartingRun: ({ context, event }) =>
        event.type === `${SNAPSHOT_EVENT}${context.startingRun?.actor.id}`,
      isRunChanged: ({ context, event }) => {
        assertEvent(event, 'xstate.snapshot.*');
        const changedId = event.type.slice(SNAPSHOT_EVENT.length);
        return isRunChanged(context, changedId, event.snapshot);
      },
    },
    actions: {
      keepRequest: assign(({ context, event }) => {
        assertEvent(event, ['runRequested', 'runOpened']);
        const isStartKept = context.request?.type === 'runRequested';
        return isStartKept && event.type === 'runOpened' ? {} : { request: event };
      }),
      raiseRequest: enqueueActions(({ context, enqueue }) => {
        if (context.request !== null) {
          enqueue.raise(context.request);
          enqueue.assign({ request: null });
        }
      }),
      listSavedRuns: assign(({ context, event, spawn }) => {
        assertEvent(event, 'runsRead');
        const savedRuns = toRunsInPauseOrder(event.runs);
        const runs = savedRuns.map(savedRun => {
          const { runId, source } = savedRun;
          const { deviceTimeZone } = context;
          const input = { deviceTimeZone, runId, source, savedRun };
          const actor = spawn('routineRun', { id: runId, input, syncSnapshot: true });
          return { actor, snapshot: actor.getSnapshot() };
        });
        return { runs, background: event.background, eventMemory: event.eventMemory };
      }),
      dropEndedRuns: enqueueActions(({ context, enqueue }) => {
        const dropped = context.runs.filter(run => !isGoing(run) && isSettled(run));
        dropped.forEach(({ actor }) => enqueue.stopChild(actor));
        enqueue.assign({ runs: context.runs.filter(run => !dropped.includes(run)) });
      }),
      startRun: enqueueActions(({ context, enqueue }) => {
        if (context.startingRun !== null) {
          enqueue.stopChild(context.startingRun.actor);
        }

        enqueue.assign(({ event, spawn }) => {
          assertEvent(event, ['runRequested', 'runOpened']);
          const { runId, source } = event;
          const { deviceTimeZone, runs, nextBlock } = context;
          const busyTaskIds = listBusyTaskIds(context);
          const input = {
            deviceTimeZone,
            runId,
            source,
            savedRun: null,
            busyTaskIds,
            nextBlock,
          };
          const actor = spawn('routineRun', { id: runId, input, syncSnapshot: true });
          const started = { actor, snapshot: actor.getSnapshot() };
          return runs.some(isGoing)
            ? { startingRun: started, message: null }
            : { runs: [...runs, started], startingRun: null, message: null };
        });
      }),
      resumeRun: enqueueActions(({ context, event, enqueue }) => {
        const [resumed] = listRequestedRun({ context, event });

        if (resumed === undefined) {
          return;
        }

        if (context.startingRun !== null) {
          enqueue.stopChild(context.startingRun.actor);
        }

        const others = context.runs.filter(run => run !== resumed);
        enqueue.assign({ runs: [...others, resumed], startingRun: null, message: null });
        enqueue.sendTo(resumed.actor, { type: 'resumed' });
      }),
      holdWaitingRuns: enqueueActions(({ context, enqueue }) => {
        const unheld = toWaitingRuns(context.runs).filter(run => !isPlainPaused(run));
        unheld.forEach(({ actor }) => enqueue.sendTo(actor, { type: 'paused' }));
      }),
      recordRunChange: assign(({ context, event }) => {
        assertEvent(event, 'xstate.snapshot.*');
        const changedId = event.type.slice(SNAPSHOT_EVENT.length);
        return toChangedRuns(context, changedId, event.snapshot);
      }),
      recordStartingRun: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, 'xstate.snapshot.*');

        if (context.startingRun === null) {
          return;
        }

        const { actor } = context.startingRun;
        const changes = toStartedRuns(context, { actor, snapshot: event.snapshot });
        enqueue.assign(changes);

        if (changes.message?.type === 'loadFailed' || changes.message?.type === 'notFound') {
          enqueue.stopChild(actor);
        }
      }),
      forwardToShownRun: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, shownRunCommands);
        const [shown] = listShownRun(context.runs);

        if (shown !== undefined) {
          enqueue.sendTo(shown.actor, event);
        }
      }),
      forwardToEveryRun: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, 'pageHidden');
        context.runs.forEach(({ actor }) => enqueue.sendTo(actor, event));
      }),
      forwardRefusal: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, 'stepRefused');
        const withStep = context.runs.filter(({ snapshot }) =>
          snapshot.context.steps.some(step => step.stepId === event.stepId)
        );
        withStep.slice(-1).forEach(({ actor }) => enqueue.sendTo(actor, event));
      }),
      closeOldestNote: enqueueActions(({ context, enqueue }) => {
        const noted = context.runs.find(run => run.snapshot.context.notes.length > 0);

        if (noted !== undefined) {
          enqueue.sendTo(noted.actor, { type: 'noteClosed' });
        }
      }),
      closeMessage: assign(({ context: { message, blockMessages } }) =>
        message === null ? { blockMessages: blockMessages.slice(1) } : { message: null }
      ),
      closeRuns: enqueueActions(({ context, enqueue }) => {
        const { runs, startingRun } = context;
        const open = startingRun === null ? runs : [...runs, startingRun];
        open.forEach(({ actor }) => {
          enqueue.sendTo(actor, { type: 'pageHidden' });
          enqueue.stopChild(actor);
        });
        enqueue.assign(emptyRunList);
      }),
    },
  });
}
