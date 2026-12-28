import { assertEvent, assign, cancel, enqueueActions } from 'xstate';

import { toExtendedTasks, toSettledBackground } from './background-task.helpers';
import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { writeRun } from './routine-run-requests.helpers';
import { readNow } from './routine-run-steps.helpers';
import {
  isReturnedRunDue,
  listBackgroundDelays,
  listChangedPlacements,
  listRecordingRun,
  toReturnedRuns,
  toUnstartedTasks,
} from './run-list-background.helpers';
import { createRunListSetup } from './run-list-setup.helpers';

const BACKGROUND_TIMER_ID = 'backgroundTimer';

export const placedTasks = ['takeStartedTasks', 'placeTasks', 'startReturnedRun'] as const;

export const changedBackground = ['keepBackground', 'startBackgroundTimer'] as const;

export function createBackgroundListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return createRunListSetup(apis, clock).extend({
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
      endBackgroundSteps: enqueueActions(({ context, enqueue }) => {
        const now = readNow(clock);
        const { tasks, ends } = toSettledBackground(context.background, now);
        enqueue.assign({ background: tasks });
        ends.forEach(({ origin, end }) => {
          const [recording] = listRecordingRun(context.runs, { origin });

          if (recording === undefined) {
            enqueue.spawnChild('saveStep', { input: end.save });
          } else {
            enqueue.sendTo(recording.actor, { type: 'backgroundStepEnded', ...end });
          }
        });
      }),
      takeStartedTasks: enqueueActions(({ context, enqueue }) => {
        const background = toUnstartedTasks(context);

        if (background.length < context.background.length) {
          enqueue.assign({ background });
          enqueue(() => writeRun(() => apis.runStore.saveBackgroundTasks(background)));
        }
      }),
      placeTasks: enqueueActions(({ context, enqueue }) => {
        listChangedPlacements(context).forEach(({ actor, ...placement }) =>
          enqueue.sendTo(actor, { type: 'tasksPlaced', ...placement })
        );
      }),
      startReturnedRun: enqueueActions(({ context, enqueue }) => {
        if (!isReturnedRunDue(context)) {
          return;
        }

        const now = readNow(clock);
        const runId = apis.ids.createId();
        toReturnedRuns(context.background, { runId, now }).forEach(({ savedRun, background }) => {
          enqueue.assign(({ spawn }) => {
            const { routineId } = savedRun;
            const { deviceTimeZone, runs } = context;
            const input = { deviceTimeZone, runId, routineId, savedRun, isStartRecorded: false };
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
