import type { Task } from './task.domain';

export type StepDoneRefusal = 'notFound' | 'taskLocked' | 'alreadyDone';

export type StepDoneResult =
  | { type: 'progress'; steps: Task['steps']; status: Task['status'] }
  | { type: 'unchanged' }
  | { type: 'refused'; refusal: StepDoneRefusal };
