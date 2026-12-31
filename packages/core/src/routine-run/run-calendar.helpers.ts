import { assertEvent } from 'xstate';

import { isSameValue } from '../change/item-changes.helpers';
import type { RunIdsInterface } from './inner-run.domain';
import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import { readNow, toCurrentRealSeconds, toStepRunContents } from './routine-run-steps.helpers';
import type { RunBlock } from './run-block.domain';
import { toBlockAfterInterruption } from './run-block.helpers';
import { toPlannedContents } from './run-block-plan.helpers';
import { toContextAfterPause } from './run-pause.helpers';

export const calendarGuards = {
  isCalendarNews: ({ context, event }: RoutineRunPieceInput) =>
    context.block !== null ||
    (event.type === 'calendarFollowed' && !isSameValue(event.nextBlock, context.nextBlock)),
  isStoppable: ({ context }: RoutineRunPieceInput) => context.source.type !== 'block',
};

export function createCalendarContents(clock: RoutineRunClock, ids: RunIdsInterface) {
  return {
    calendarFollowed: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'calendarFollowed');
      const { nextBlock, endsAt, lists } = event;
      const { block } = context;
      const now = readNow(clock);
      const isMoved = block !== null && endsAt !== null && endsAt !== block.endsAt;
      return {
        nextBlock,
        blockLists: lists,
        block: isMoved ? toBlockWithEnd(block, endsAt, now) : block,
      };
    },
    stepsPlanned: ({ context }: RoutineRunPieceInput) => {
      const { isStepStarted, pausedAt, currentStartedAt } = context;
      const isAtStart = !isStepStarted && pausedAt === null;
      return toPlannedContents(context, ids, isAtStart ? currentStartedAt : readNow(clock));
    },
    stepStarted: { isStepStarted: true },
    blockEndFollowed: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'blockEnded');
      const { block } = context;
      return { block: block === null ? null : { ...block, endsAt: event.endedAt } };
    },
    blockEnded: ({ context, event }: RoutineRunPieceInput) => {
      const endedAt = event.type === 'blockEnded' ? event.endedAt : context.block?.endsAt;
      return toBlockEndContents(context, endedAt ?? readNow(clock));
    },
  };
}

function toBlockWithEnd(block: RunBlock, endsAt: number, endSetAt: number): RunBlock {
  const { announcements } = block;
  return announcements === undefined
    ? { ...block, endsAt }
    : { ...block, endsAt, announcements: { ...announcements, endSetAt } };
}

function toBlockEndContents(
  context: RoutineRunContext,
  endedAt: number
): Partial<RoutineRunContext> {
  const played = toContextAfterPause(context, endedAt);
  const step = played.steps[played.currentIndex];

  if (step === undefined || !played.isStepStarted) {
    return { ...played, currentStartedAt: endedAt, pausedAt: null, pauseSeconds: null };
  }

  const { taskId, stepId, stepTitle, completionCount, elapsedSeconds = 0 } = step;
  const realSeconds = toCurrentRealSeconds(played, endedAt);
  const request = {
    id: taskId,
    stepId,
    elapsedSeconds: elapsedSeconds + realSeconds,
    completionCount,
    runId: played.runId,
  };
  return {
    ...played,
    ...toStepRunContents(played, { outcome: 'interrupted', realSeconds, endedAt }),
    ...toBlockAfterInterruption(played, { realSeconds, endedAt }),
    saves: [...played.saves, { type: 'interruptStep', request, stepTitle }],
  };
}
