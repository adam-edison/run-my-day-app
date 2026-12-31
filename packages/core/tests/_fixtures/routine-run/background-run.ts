import { vi } from 'vitest';

import {
  type RunListActor,
  type RunSource,
  type RunStoreInterface,
  toBackgroundSteps,
  toRoutineRunState,
  toRunOutline,
} from '../../../src/routine-run/routine-run';
import type { Routine } from '../../../src/routine/routine';
import type { Task } from '../../../src/task/task';
import { toTask } from '../routine-editor/ready-routine-editor';
import { openRunList } from './run-list';

const MINUTE = 60 * 1000;

export type StepLine = [title: string, minutes: number, kind?: 'background'];

export function toStepTask(title: string, lines: StepLine[]): Task {
  const task = toTask(title, 0);
  const steps = lines.map(([stepTitle, minutes, kind]) => ({
    ...toTask(stepTitle, minutes * 60).steps[0],
    title: stepTitle,
    runsInBackground: kind === 'background',
  }));
  return { ...task, steps: steps as Task['steps'] };
}

export function toLaundry(): Task {
  return toStepTask('Laundry', [
    ['Load washer', 5],
    ['Wash', 45, 'background'],
    ['Load dryer', 5],
    ['Dry', 90, 'background'],
    ['Fold', 10],
  ]);
}

export function toWashingTask(): Task {
  return toStepTask('Laundry', [
    ['Load washer', 5],
    ['Wash', 45, 'background'],
    ['Load dryer', 5],
  ]);
}

export function toSoakTask(): Task {
  const curtains = toStepTask('Curtains', [
    ['Soak', 10, 'background'],
    ['Rinse', 5],
  ]);
  const steps = curtains.steps.map(step =>
    step.title === 'Soak' ? { ...step, loopCount: 2 } : step
  );
  return { ...curtains, steps };
}

export async function openRunAt(
  time: string,
  routines: Record<string, (Task | Routine)[]>,
  runStore?: RunStoreInterface
) {
  vi.setSystemTime(toMoment(time));
  const { actor, runLogApi, markStepDone } = openRunList(routines, runStore);
  await vi.advanceTimersByTimeAsync(0);
  return { actor, runLogApi, markStepDone };
}

export async function startRoutine(actor: RunListActor, routineId: string): Promise<void> {
  await startByHand(actor, { type: 'routine', id: routineId });
}

export async function startByHand(actor: RunListActor, source: RunSource): Promise<void> {
  actor.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
  await vi.advanceTimersByTimeAsync(0);
}

export async function playUntil(time: string): Promise<void> {
  await vi.advanceTimersByTimeAsync(toMoment(time) - Date.now());
}

export function readCurrent(actor: RunListActor): string {
  const { phase, name, steps, currentIndex } = toRoutineRunState(actor.getSnapshot());
  const title = steps[currentIndex]?.stepTitle ?? 'nothing';
  return `${name}: ${title}, ${phase}`;
}

export function readBackground(actor: RunListActor): string[] {
  const state = toRoutineRunState(actor.getSnapshot());
  return toBackgroundSteps(state).map(
    ({ stepTitle, endsAt }) => `${stepTitle}, ${Math.round((endsAt - Date.now()) / MINUTE)} min`
  );
}

export function readOpenedLines(actor: RunListActor): string[] {
  const state = toRoutineRunState(actor.getSnapshot());
  const closed = toRunOutline(state, new Set()).filter(({ fold }) => fold === 'closed');
  const closedKeys = new Set(closed.map(({ key }) => key));
  return toRunOutline(state, closedKeys).map(line => `${line.name}, ${line.phase}`);
}

export function endByHand(
  actor: RunListActor,
  type: 'backgroundDone' | 'backgroundSkipped' | 'backgroundTaskSkipped'
): void {
  const [task] = actor.getSnapshot().context.background;
  const id = task?.id ?? '';
  actor.send(
    type === 'backgroundTaskSkipped'
      ? { type, id }
      : { type, id, stepIndex: task?.currentIndex ?? 0 }
  );
}

function toMoment(time: string): number {
  return Date.parse(`2026-12-16T${time}:00.000Z`);
}
