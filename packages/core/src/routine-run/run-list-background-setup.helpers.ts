import { assertEvent, assign, cancel, enqueueActions } from 'xstate';

import { toSettledTask, toTasksEndedByHand } from './background-step-end.helpers';
import { toExtendedTasks } from './background-task.helpers';
import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { writeRun } from './routine-run-requests.helpers';
import { readNow } from './routine-run-steps.helpers';
import {
  listBackgroundDelays,
  listChangedPlacements,
  toRecordedTasks,
  toUnstartedTasks,
} from './run-list-background.helpers';
import { listBlockStartsAfter } from './run-restore.helpers';
import { listBlockStartsAfterReturn } from './run-list-blocks.helpers';
import { listHeldTaskIds } from './sleep-following.helpers';
import type { RunListPieceInput } from './run-list.domain';
import { isReturnedRunDue, toReturnedRuns } from './run-list-returned.helpers';
import { createDeviceListSetup } from './run-list-device-setup.helpers';

const BACKGROUND_TIMER_ID = 'backgroundTimer';

export const placedTasks = ['takeStartedTasks', 'placeTasks', 'startReturnedRun'] as const;

export const changedBackground = ['keepBackground', 'startBackgroundTimer'] as const;

export const endedByHand = {
  actions: ['endBackgroundStepByHand', ...changedBackground, ...placedTasks],
} as const;

export function createBackgroundListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return createDeviceListSetup(apis, clock).extend({
    actions: {
      addBackgroundTasks: assign(({ context, event }) => {
        assertEvent(event, 'tasksLeft');
        return { background: [...context.background, ...event.tasks] };
      }),
      extendBackgroundTask: assign(({ context, event }) => {
        assertEvent(event, 'backgroundExtended');
        const now = readNow(clock);
        return { background: toExtendedTasks(context.background, event, now) };
      }),
      endBackgroundStepByHand: assign(({ context, event }) => {
        assertEvent(event, ['backgroundDone', 'backgroundSkipped', 'backgroundTaskSkipped']);
        const now = readNow(clock);
        return { background: toTasksEndedByHand(context.background, event, now) };
      }),
      keepBackground: ({ context }) => {
        writeRun(() => apis.runStore.saveBackgroundTasks(context.background));
      },
      startBackgroundTimer: enqueueActions(({ context, enqueue }) => {
        const now = readNow(clock);
        enqueue.cancel(BACKGROUND_TIMER_ID);
        listBackgroundDelays(context.background, now).forEach(delay =>
          enqueue.raise({ type: 'backgroundTimeUp' }, { id: BACKGROUND_TIMER_ID, delay })
        );
      }),
      endBackgroundSteps: assign(({ context }) => {
        const now = readNow(clock);
        return { background: context.background.map(task => toSettledTask(task, now)) };
      }),
      takeStartedTasks: enqueueActions(({ context, enqueue }) => {
        const background = toUnstartedTasks(context);

        if (background.length < context.background.length) {
          enqueue.assign({ background });
          enqueue(() => writeRun(() => apis.runStore.saveBackgroundTasks(background)));
        }
      }),
      placeTasks: enqueueActions(({ context, event, enqueue }) => {
        const now = readNow(clock);
        const heldTaskIds = listTasksHeldBySleep({ context, event }, now);
        listChangedPlacements(context, now, heldTaskIds).forEach(({ actor, ...placement }) => {
          const [heldFrom = null] = listBlockStartsAfterReturn(context, placement, now);
          enqueue.sendTo(actor, { type: 'tasksPlaced', ...placement, heldFrom });
        });

        if (context.background.some(({ ends }) => ends.length > 0)) {
          const background = toRecordedTasks(context);
          enqueue.assign({ background });
          enqueue(() => writeRun(() => apis.runStore.saveBackgroundTasks(background)));
        }
      }),
      startReturnedRun: enqueueActions(({ context, event, enqueue }) => {
        const now = readNow(clock);
        const heldTaskIds = listTasksHeldBySleep({ context, event }, now);

        if (!isReturnedRunDue(context, heldTaskIds)) {
          return;
        }

        const runId = apis.ids.createId();
        toReturnedRuns(context, { runId, now, heldTaskIds }).forEach(({ savedRun, background }) => {
          const returnedAt = savedRun.currentStartedAt;
          const listed = { ...context, runs: [savedRun], background };
          const [heldFrom = null] = listBlockStartsAfter(returnedAt - 1, listed, {
            ...context,
            now,
          });
          enqueue.assign(({ spawn }) => {
            const { source } = savedRun;
            const { deviceTimeZone, runs } = context;
            const { nextBlock } = context;
            const saved = { savedRun, isStartRecorded: false, heldFrom };
            const input = { deviceTimeZone, runId, source, nextBlock, ...saved };
            const actor = spawn('routineRun', { id: runId, input, syncSnapshot: true });
            const returned = { actor, snapshot: actor.getSnapshot() };
            return { runs: [...runs, returned], background, message: null };
          });
          enqueue(() => writeRun(() => apis.runStore.saveBackgroundTasks(background)));
        });
      }),
      stopBackgroundTimer: cancel(BACKGROUND_TIMER_ID),
    },
  });
}

function listTasksHeldBySleep({ context, event }: RunListPieceInput, now: number): string[] {
  const endedByHand = 'id' in event ? event.id : null;
  const held = listHeldTaskIds(context.background, context.sleep, now);
  return held.filter(id => id !== endedByHand);
}
