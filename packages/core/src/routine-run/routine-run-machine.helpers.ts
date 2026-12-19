import { assertEvent } from 'xstate';

import type {
  RoutineRunClock,
  RoutineRunContext,
  RoutineRunPieceInput,
  StepInterrupt,
  StepSave,
} from './routine-run.domain';
import type { RunEndRecord, RunStartRecord, StepRunRecord } from './run-record.domain';
import { toCurrentEndsAt } from './run-time.helpers';

export function readNow(clock: RoutineRunClock): number {
  return clock.now().getTime();
}

export function toTimeLeft(context: RoutineRunContext, clock: RoutineRunClock): number {
  if (context.pausedLeft !== null) {
    return context.pausedLeft;
  }
  const endsAt = toCurrentEndsAt(context);
  return Math.max(0, endsAt - readNow(clock));
}

export function toCurrentStepEstimate(context: RoutineRunContext): number {
  return context.steps[context.currentIndex]?.estimateSeconds ?? 0;
}

export function toEndedStepContents(
  context: RoutineRunContext,
  realSeconds: number,
  endedAt: number
) {
  const step = context.steps[context.currentIndex];

  if (step === undefined) {
    return {};
  }

  const save: StepSave = {
    request: { id: step.taskId, stepId: step.stepId, timeSpentSeconds: realSeconds },
    stepTitle: step.stepTitle,
  };
  const stepRun: StepRunRecord = {
    taskId: step.taskId,
    stepId: step.stepId,
    startedAt: new Date(context.currentStartedAt).toISOString(),
    estimateSeconds: step.estimateSeconds,
    realSeconds,
  };
  return {
    currentIndex: context.currentIndex + 1,
    currentStartedAt: endedAt,
    stepRuns: [...context.stepRuns, stepRun],
    saves: [...context.saves, save],
  };
}

export function toSaveRefusalContents({ context, event }: RoutineRunPieceInput) {
  assertEvent(event, 'saveRefused');
  const save = readFirstSave(context);
  return { notes: [...context.notes, { stepTitle: save.stepTitle, reason: event.reason }] };
}

export function readFirstSave(context: RoutineRunContext): StepSave {
  const [save] = context.saves;

  if (save === undefined) {
    throw new Error('No step save is waiting');
  }

  return save;
}

export function readFirstInterrupt(context: RoutineRunContext): StepInterrupt {
  const [interrupt] = context.interrupts;

  if (interrupt === undefined) {
    throw new Error('No step interrupt is waiting');
  }

  return interrupt;
}

export function toInterruptRefusalContents({ context, event }: RoutineRunPieceInput) {
  assertEvent(event, 'interruptRefused');
  const interrupt = readFirstInterrupt(context);
  return {
    notes: [...context.notes, { stepTitle: interrupt.stepTitle, reason: event.reason }],
  };
}

export function toRunStartRecord(context: RoutineRunContext): RunStartRecord {
  const { runId, routineId, routineName, runStartedAt } = context;
  return { runId, routineId, routineName, startedAt: runStartedAt };
}

export function toRunEndRecord(context: RoutineRunContext): RunEndRecord {
  const { runId, routineId, routineName, stepRuns } = context;
  const endedAt = new Date(context.currentStartedAt).toISOString();
  return { runId, routineId, routineName, endedAt, stepRuns };
}

export function toStopContents(context: RoutineRunContext, clock: RoutineRunClock) {
  const step = context.steps[context.currentIndex];

  if (step === undefined) {
    return {};
  }

  const elapsedSeconds = toElapsedSeconds(context, clock);
  const request = {
    id: step.taskId,
    stepId: step.stepId,
    timeSpentSeconds: elapsedSeconds || null,
    routineId: context.routineId,
    runId: context.runId,
    routineName: context.routineName,
    completedSteps: context.currentIndex,
  };
  return { interrupts: [...context.interrupts, { request, stepTitle: step.stepTitle }] };
}

function toElapsedSeconds(context: RoutineRunContext, clock: RoutineRunClock): number {
  if (context.pausedLeft !== null) {
    const estimate = toCurrentStepEstimate(context);
    const leftSeconds = Math.ceil(context.pausedLeft / 1000);
    return Math.max(0, estimate - leftSeconds);
  }
  const elapsed = (readNow(clock) - context.currentStartedAt) / 1000;
  const rounded = Math.round(elapsed);
  return Math.max(0, rounded);
}
