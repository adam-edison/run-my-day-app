import { assertEvent } from 'xstate';

import { isSameValue } from '../change/item-changes.helpers';
import type { RunIdsInterface } from './inner-run.domain';
import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
} from './routine-run.domain';
import {
  readNow,
  toCurrentRealSeconds,
  toEndedStepContents,
  toStepRunContents,
} from './routine-run-steps.helpers';
import { toBlockAfterInterruption } from './run-block.helpers';
import { toPlannedContents } from './run-block-plan.helpers';
import { toContextAfterPause } from './run-pause.helpers';
import { toCurrentEndsAt } from './run-time.helpers';

export function createCalendarGuards(clock: RoutineRunClock) {
  return {
    isBlockPast: ({ context }: RoutineRunPieceInput) =>
      context.block !== null && context.block.endsAt <= readNow(clock),
    isCalendarNews: ({ context, event }: RoutineRunPieceInput) =>
      context.block !== null ||
      (event.type === 'calendarFollowed' && !isSameValue(event.nextBlock, context.nextBlock)),
    isStoppable: ({ context }: RoutineRunPieceInput) => context.source.type !== 'block',
  };
}

export function createCalendarContents(clock: RoutineRunClock, ids: RunIdsInterface) {
  return {
    calendarFollowed: ({ context, event }: RoutineRunPieceInput) => {
      assertEvent(event, 'calendarFollowed');
      const { nextBlock, endsAt, lists } = event;
      const { block } = context;
      return {
        nextBlock,
        blockLists: lists,
        block: block === null ? null : { ...block, endsAt: endsAt ?? block.endsAt },
      };
    },
    stepsPlanned: ({ context }: RoutineRunPieceInput) => {
      const now = readNow(clock);
      return toPlannedContents(context, ids, now);
    },
    stepStarted: { isStepStarted: true },
    blockEnded: ({ context, event }: RoutineRunPieceInput) => {
      const endedAt = event.type === 'blockEnded' ? event.endedAt : context.block?.endsAt;
      return toBlockEndContents(context, endedAt ?? readNow(clock));
    },
  };
}

function toBlockEndContents(
  context: RoutineRunContext,
  endedAt: number
): Partial<RoutineRunContext> {
  const resumed = toContextAfterPause(context, endedAt);
  const played = { ...resumed, ...toContentsOfLastStep(resumed, endedAt) };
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

function toContentsOfLastStep(context: RoutineRunContext, endedAt: number) {
  const { steps, currentIndex, isStepStarted, pausedAt } = context;
  const stepEndsAt = toCurrentEndsAt(context);
  const isPlayingToEnd = steps[currentIndex]?.waitForDone === false && pausedAt === null;
  const isTimeUp = isStepStarted && isPlayingToEnd && stepEndsAt <= endedAt;
  const realSeconds = toCurrentRealSeconds(context, stepEndsAt);
  return isTimeUp ? toEndedStepContents(context, realSeconds, stepEndsAt) : {};
}
