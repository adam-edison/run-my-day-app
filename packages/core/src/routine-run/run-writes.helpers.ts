import type { RoutineRunApis, RoutineRunClock, RoutineRunPieceInput } from './routine-run.domain';
import { writeRun } from './routine-run-requests.helpers';
import { readNow } from './routine-run-steps.helpers';
import { toSavedRun } from './saved-run.helpers';

export function createRunWrites({ runStore }: RoutineRunApis, clock: RoutineRunClock) {
  return {
    takeRuns: ({ context }: RoutineRunPieceInput) => {
      if (context.steps.length > 0) {
        writeRun(() => runStore.takeRuns(context.currentStartedAt));
      }
    },
    saveRun: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      const run = toSavedRun(context, now);
      writeRun(() => runStore.saveRun(run));
    },
    removeRun: ({ context }: RoutineRunPieceInput) => {
      writeRun(() => runStore.removeRun(context.runId));
    },
  };
}
