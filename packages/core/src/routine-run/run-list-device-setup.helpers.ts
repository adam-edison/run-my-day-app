import { assertEvent, assign, enqueueActions } from 'xstate';

import type { RoutineRunApis, RoutineRunClock } from './routine-run.domain';
import { isReadBeforeMove, isRequestElsewhere, toMovedRequests } from './run-list-changes.helpers';
import {
  hasRunsElsewhere,
  toRestoredRuns,
  toRunsJoinedHere,
  toRunsLeftHere,
  toTasksJoinedHere,
  toUnlistedRuns,
  withJoinedRuns,
} from './run-list-moves.helpers';
import { toJoinedMemory } from '../running-device/joined-events.helpers';
import { readNow } from './routine-run-steps.helpers';
import { toRunsAsScheduled } from './run-restore.helpers';
import { takeRuns } from './run-list-requests.helpers';
import { createRunListSetup } from './run-list-setup.helpers';
import { isGoing } from './run-list-state.helpers';

export function createDeviceListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return createRunListSetup(apis, clock).extend({
    guards: {
      isReadBeforeMove,
      isRequestElsewhere,
      hasRunsElsewhere: ({ context }) => hasRunsElsewhere(context),
      isShownElsewhere: ({ context }) =>
        hasRunsElsewhere(context) || context.blocksElsewhere.waiting.length > 0,
    },
    actions: {
      raiseMovedRequest: enqueueActions(({ context, enqueue }) => {
        toMovedRequests(context).forEach(request => enqueue.raise(request));
        enqueue.assign({ request: null });
      }),
      followDevice: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, 'runsRead');
        const read = toRunsAsScheduled(event, { ...context, now: readNow(clock) });
        const { background, elsewhere } = read;
        const isHere = elsewhere === null;
        const eventMemory = isHere
          ? toJoinedMemory(context.eventMemory, read.eventMemory)
          : read.eventMemory;
        const left = toRunsLeftHere(context.runs, event);
        const movedAway = context.runs.filter(run => !left.includes(run));
        const unlisted = toUnlistedRuns(left, read);
        const message = elsewhere !== null && movedAway.length > 0 ? null : context.message;
        movedAway.forEach(({ actor }) => enqueue.stopChild(actor));
        enqueue.assign(({ spawn }) => {
          const joined = toRestoredRuns(unlisted, context, input =>
            spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
          );
          const runs = withJoinedRuns(left, joined);
          return { runs, background, eventMemory, elsewhere, message };
        });
      }),
      joinRunsElsewhere: enqueueActions(({ context, enqueue }) => {
        const { elsewhere } = context;

        if (elsewhere === null || !context.runs.some(isGoing)) {
          return;
        }

        const moved = toRunsAsScheduled(elsewhere, { ...context, now: readNow(clock) });
        enqueue.assign(({ spawn }) => {
          const runs = toRunsJoinedHere(context, moved.runs, input =>
            spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
          );
          const background = toTasksJoinedHere(context);
          const { eventMemory, takenAt: movedFromTakenAt } = moved;
          return { runs, background, eventMemory, elsewhere: null, movedFromTakenAt };
        });
        enqueue.raise({ type: 'blocksConfirmed' });

        if (elsewhere.background.length > 0) {
          enqueue.raise({ type: 'backgroundTimeUp' });
        }
      }),
      moveRunsHere: assign(({ context, spawn }) => {
        const elsewhere = context.elsewhere ?? { ...context, runs: [], background: [] };
        const read = toRunsAsScheduled(elsewhere, { ...context, now: readNow(clock) });
        const runs = toRunsJoinedHere(context, read.runs, input =>
          spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
        );
        const movedFromTakenAt = context.elsewhere?.takenAt ?? context.movedFromTakenAt;
        const { eventMemory } = read;
        const background = toTasksJoinedHere(context);
        const moved = { runs, background, eventMemory, movedFromTakenAt };
        return { ...moved, elsewhere: null, message: null };
      }),
      takeRuns: () => takeRuns(apis.runStore, clock),
    },
  });
}
