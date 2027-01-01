import type { Due, TaskStatus } from '@run-my-day/core/task';

export interface CompletionView {
  status: TaskStatus;
  completedDue: Due | null;
  isSlidingIn: boolean;
  message: string | null;
}

export type OpenStepsChoice = 'kept' | 'finished';
