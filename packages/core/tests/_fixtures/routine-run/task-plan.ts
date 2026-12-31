import { toRunPlan } from '../../../src/routine-run/run-plan.helpers';
import type { Task } from '../../../src/task/task';
import { newYorkHistory } from './routine-run';

export function toTaskPlan(task: Task) {
  return toRunPlan({ type: 'task', task }, newYorkHistory, '2026-12-16T12:00:00.000Z');
}
