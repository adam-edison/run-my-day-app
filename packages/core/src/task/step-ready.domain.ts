import type { StepDoneRefusal } from './step-done.domain';
import type { Task } from './task.domain';

export type StepReadyRefusal = Exclude<StepDoneRefusal, 'alreadyDone'>;

export type StepReadyResult =
  | { type: 'progress'; steps: Task['steps']; status: Task['status'] }
  | { type: 'unchanged' }
  | { type: 'refused'; refusal: StepReadyRefusal };
