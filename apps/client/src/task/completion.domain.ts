import type { Due, TaskStatus } from '@run-my-day/core/task';

export interface CompletionView {
  status: TaskStatus;
  completedDue: Due | null;
  isSlidingIn: boolean;
  nextDueText: string | null;
}

export type OpenStepsChoice = 'kept' | 'finished';

export interface CompletionToastProps {
  nextDueText: string | null;
  canUndo: boolean;
  onUndo: () => void;
  onClose: () => void;
}
