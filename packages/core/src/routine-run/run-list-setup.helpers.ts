import { assertEvent, assign, enqueueActions, setup } from 'xstate';

import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { createRoutineRunMachine } from './routine-run.machine';
import {
  emptyRunList,
  type RunListMachineTypes,
  shownRunCommands,
  stepEndCommands,
} from './run-list.domain';
import {
  isOccupied,
  isPressedAgain,
  isRunChanged,
  isSettled,
  isStarting,
  listRequestedRun,
  listRunsToPause,
  toChangedRuns,
  toStartedRuns,
} from './run-list-changes.helpers';
import { listBusyTaskIds } from './run-list-background.helpers';
import { toRestoredRuns } from './run-list-moves.helpers';
import { toRunsAsScheduled } from './run-restore.helpers';
import { readNow } from './routine-run-steps.helpers';
import {
  createBlockListsRead,
  createNewestRunsRead,
  createSavedRunsRead,
} from './run-list-requests.helpers';
import { isGoing, listCurrentMessages, listShownRun } from './run-list-state.helpers';

const SNAPSHOT_EVENT = 'xstate.snapshot.';

export function createRunListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return setup({
    types: {} as RunListMachineTypes,
    actors: {
      readSavedRuns: createSavedRunsRead(apis),
      readBlockLists: createBlockListsRead(apis),
      readNewestRuns: createNewestRunsRead(apis.runStore),
      routineRun: createRoutineRunMachine(apis, clock),
    },
    guards: {
      isRunListed: input => listRequestedRun(input).length > 0,
      isStarting,
      isOccupied,
      isPressedAgain,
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
        assertEvent(event, ['runRequested', 'runOpened', 'runHere']);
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
        const read = toRunsAsScheduled(event, { ...context, now: readNow(clock) });
        const runs = toRestoredRuns(read.runs, context, input =>
          spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
        );
        const { background, eventMemory, elsewhere } = read;
        const restoredBlockRunIds = eventMemory.blocks.map(({ runId }) => runId);
        return { runs, background, eventMemory, restoredBlockRunIds, elsewhere };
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
          assertEvent(event, ['runRequested', 'runOpened', 'startConfirmed']);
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
        const toPause = listRunsToPause(context);
        const pausedIds = toPause.map(({ actor }) => actor.id);
        toPause.forEach(({ actor }) => enqueue.sendTo(actor, { type: 'paused' }));
        enqueue.assign({
          runIdsToPause: context.runIdsToPause.filter(id => pausedIds.includes(id)),
        });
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
      recordStepEnd: assign(({ event }) => {
        assertEvent(event, stepEndCommands);
        return { lastPressedAt: event.pressedAt ?? null };
      }),
      forwardToShownRun: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, shownRunCommands);
        const [shown] = listShownRun(context.runs);

        if (shown !== undefined) {
          enqueue.sendTo(shown.actor, event);
        }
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
      closeMessage: assign(({ context }) =>
        context.message === null
          ? { blockMessages: listCurrentMessages(context).slice(0, -1) }
          : { message: null }
      ),
      closeRuns: enqueueActions(({ context, enqueue }) => {
        const { runs, startingRun } = context;
        const open = startingRun === null ? runs : [...runs, startingRun];
        open.forEach(({ actor }) => enqueue.stopChild(actor));
        enqueue.assign(emptyRunList);
      }),
    },
  });
}
