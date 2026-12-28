import { assertEvent, assign, enqueueActions, setup } from 'xstate';

import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { createRoutineRunMachine } from './routine-run.machine';
import { emptyRunList, type RunListMachineTypes, shownRunCommands } from './run-list.domain';
import {
  isOccupied,
  isPlainPaused,
  isReadBeforeMove,
  isRequestElsewhere,
  isRunChanged,
  isSettled,
  isStarting,
  listRequestedRun,
  toChangedRuns,
  toStartedRuns,
} from './run-list-changes.helpers';
import {
  hasRunsElsewhere,
  toRestoredRuns,
  toRunsLeftHere,
  toRunsMovedHere,
  toUnlistedRuns,
} from './run-list-moves.helpers';
import { createNewestRunsRead, createSavedRunsRead, takeRuns } from './run-list-requests.helpers';
import { isGoing, listShownRun, toWaitingRuns } from './run-list-state.helpers';

const SNAPSHOT_EVENT = 'xstate.snapshot.';

export function createRunListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return setup({
    types: {} as RunListMachineTypes,
    actors: {
      readSavedRuns: createSavedRunsRead(apis.runStore),
      readNewestRuns: createNewestRunsRead(apis.runStore),
      routineRun: createRoutineRunMachine(apis, clock),
    },
    guards: {
      isRunListed: input => listRequestedRun(input).length > 0,
      isStarting,
      isOccupied,
      isReadBeforeMove,
      isRequestElsewhere,
      hasRunsElsewhere: ({ context }) => hasRunsElsewhere(context),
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
      raiseMovedRequest: enqueueActions(({ context, enqueue }) => {
        const { request } = context;

        if (request?.type === 'runRequested') {
          const [listed] = listRequestedRun({ context, event: request });
          enqueue.raise(listed === undefined ? { ...request, type: 'startConfirmed' } : request);
        }

        enqueue.assign({ request: null });
      }),
      listSavedRuns: assign(({ context, event, spawn }) => {
        assertEvent(event, 'runsRead');
        const runs = toRestoredRuns(event.runs, context, input =>
          spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
        );
        return { runs, elsewhere: event.elsewhere };
      }),
      followDevice: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, 'runsRead');
        const left = toRunsLeftHere(context.runs, event);
        const movedAway = context.runs.filter(run => !left.includes(run));
        const unlisted = toUnlistedRuns(context, event);
        const message = movedAway.length > 0 ? null : context.message;
        movedAway.forEach(({ actor }) => enqueue.stopChild(actor));
        enqueue.assign(({ spawn }) => {
          const joined = toRestoredRuns(unlisted, context, input =>
            spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
          );
          return { runs: [...joined, ...left], elsewhere: event.elsewhere, message };
        });
      }),
      joinRunsElsewhere: assign(({ context, spawn }) => {
        if (context.elsewhere === null || !context.runs.some(isGoing)) {
          return {};
        }

        const joined = toRunsMovedHere(context, clock, input =>
          spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
        );
        const movedFromTakenAt = context.elsewhere.takenAt;
        return { runs: [...joined, ...context.runs], elsewhere: null, movedFromTakenAt };
      }),
      moveRunsHere: assign(({ context, spawn }) => {
        const moved = toRunsMovedHere(context, clock, input =>
          spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
        );
        const movedFromTakenAt = context.elsewhere?.takenAt ?? context.movedFromTakenAt;
        const runs = [...context.runs, ...moved];
        return { runs, elsewhere: null, movedFromTakenAt, message: null };
      }),
      takeRuns: () => takeRuns(apis.runStore, clock),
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
          const { runId, routineId } = event;
          const { deviceTimeZone, runs } = context;
          const input = { deviceTimeZone, runId, routineId, savedRun: null };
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
      closeMessage: assign({ message: null }),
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
