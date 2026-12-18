import { vi } from 'vitest';
import { createActor } from 'xstate';

import type {
  DayAndTimeHistory,
  DayAndTimeVersion,
} from '../../../src/day-and-time/day-and-time.domain';
import type { Routine } from '../../../src/routine/routine';
import { createRoutineRunMachine, type RoutineRunApis } from '../../../src/routine-run/routine-run';
import { toRunSteps } from '../../../src/routine-run/run-plan.helpers';
import {
  markStepDone,
  restartRecurringTask,
  type Task,
  toStatusAfterSteps,
} from '../../../src/task/task';
import { toRoutine } from '../routine-editor/ready-routine-editor';

type MarkStepDone = RoutineRunApis['taskApi']['markStepDone'];

export const newYorkHistory: DayAndTimeHistory = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    timeZoneMode: 'fixed',
    dayStartsAt: '04:00',
    timeZone: 'America/New_York',
    firstDayOfWeek: 'monday',
  },
];

export function toPlayingTitles(tasks: Task[], now: string): string[] {
  const routine = toRoutine('Morning routine', tasks);
  const steps = toRunSteps(routine, newYorkHistory, now);
  return steps.map(step => step.taskTitle);
}

export function completeAt(task: Task, now: string): Task {
  const [step] = task.steps;
  const steps = markStepDone(task.steps, step?.id ?? '', 60);
  const status = toStatusAfterSteps(steps, task.status);
  return restartRecurringTask({ ...task, steps, status }, { history: newYorkHistory, now });
}

export function startRun(tasks: Task[], markStepDoneRequest: MarkStepDone) {
  const routine = toRoutine('Morning routine', tasks);
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  return startRunOf(routine, getRoutine, markStepDoneRequest);
}

export function startRunWithSettings(tasks: Task[], versions: DayAndTimeVersion[]) {
  const routine = toRoutine('Morning routine', tasks);
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  const apis = toApis(getRoutine, vi.fn());
  const listDayAndTimeHistory = vi.fn().mockResolvedValue(versions);
  return startRunWith(routine, { ...apis, dayAndTimeApi: { listDayAndTimeHistory } });
}

export function startMissingRun() {
  const routine = toRoutine('Morning routine', []);
  const getRoutine = vi.fn().mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
  return startRunOf(routine, getRoutine, vi.fn());
}

export function toSentTimes(markStepDoneRequest: MarkStepDone): number[] {
  const calls = vi.mocked(markStepDoneRequest).mock.calls;
  return calls.map(([request]) => request.timeSpentSeconds ?? 0);
}

export function toMarkedDone(task: Task) {
  return vi.fn<MarkStepDone>().mockResolvedValue({ type: 'markedDone', task });
}

export function waitingForDone(task: Task): Task {
  return { ...task, steps: task.steps.map(step => ({ ...step, waitForDone: true })) };
}

export function startRunOf(
  routine: Routine,
  getRoutine: RoutineRunApis['routineApi']['getRoutine'],
  markStepDoneRequest: MarkStepDone
) {
  return startRunWith(routine, toApis(getRoutine, markStepDoneRequest));
}

function toApis(
  getRoutine: RoutineRunApis['routineApi']['getRoutine'],
  markStepDoneRequest: MarkStepDone
): RoutineRunApis {
  return {
    routineApi: { getRoutine },
    taskApi: { markStepDone: markStepDoneRequest },
    dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) },
  };
}

function startRunWith(routine: Routine, apis: RoutineRunApis) {
  const machine = createRoutineRunMachine(apis, { now: () => new Date() });
  const input = { routineId: routine.id, deviceTimeZone: 'America/New_York' };
  const actor = createActor(machine, { input });
  actor.start();
  return actor;
}
