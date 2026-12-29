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
import { takeRuns } from './run-list-requests.helpers';
import { createRunListSetup } from './run-list-setup.helpers';
import { isGoing } from './run-list-state.helpers';

export function createDeviceListSetup(apis: RoutineRunApis, clock: RoutineRunClock) {
  return createRunListSetup(apis, clock).extend({
    guards: {
      isReadBeforeMove,
      isRequestElsewhere,
      hasRunsElsewhere: ({ context }) => hasRunsElsewhere(context),
    },
    actions: {
      raiseMovedRequest: enqueueActions(({ context, enqueue }) => {
        toMovedRequests(context).forEach(request => enqueue.raise(request));
        enqueue.assign({ request: null });
      }),
      followDevice: enqueueActions(({ context, event, enqueue }) => {
        assertEvent(event, 'runsRead');
        const { background, elsewhere } = event;
        const left = toRunsLeftHere(context.runs, event);
        const movedAway = context.runs.filter(run => !left.includes(run));
        const unlisted = toUnlistedRuns(left, event);
        const message = elsewhere !== null && movedAway.length > 0 ? null : context.message;
        movedAway.forEach(({ actor }) => enqueue.stopChild(actor));
        enqueue.assign(({ spawn }) => {
          const joined = toRestoredRuns(unlisted, context, input =>
            spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
          );
          return { runs: withJoinedRuns(left, joined), background, elsewhere, message };
        });
      }),
      joinRunsElsewhere: enqueueActions(({ context, enqueue }) => {
        const { elsewhere } = context;

        if (elsewhere === null || !context.runs.some(isGoing)) {
          return;
        }

        enqueue.assign(({ spawn }) => {
          const runs = toRunsJoinedHere(context, clock, input =>
            spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
          );
          const background = toTasksJoinedHere(context);
          return { runs, background, elsewhere: null, movedFromTakenAt: elsewhere.takenAt };
        });

        if (elsewhere.background.length > 0) {
          enqueue.raise({ type: 'backgroundTimeUp' });
        }
      }),
      moveRunsHere: assign(({ context, spawn }) => {
        const runs = toRunsJoinedHere(context, clock, input =>
          spawn('routineRun', { id: input.runId, input, syncSnapshot: true })
        );
        const movedFromTakenAt = context.elsewhere?.takenAt ?? context.movedFromTakenAt;
        const background = toTasksJoinedHere(context);
        return { runs, background, elsewhere: null, movedFromTakenAt, message: null };
      }),
      takeRuns: () => takeRuns(apis.runStore, clock),
    },
  });
}
