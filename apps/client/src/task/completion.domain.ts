import type { Due, TaskStatus } from '@run-my-day/core/task';
import type { PropsWithChildren } from 'react';

export interface CompletionView {
  status: TaskStatus;
  completedDue: Due | null;
  isSlidingIn: boolean;
  nextDueText: string | null;
}

export type ClosableToastProps = PropsWithChildren<{
  message: string | null;
  onClose: () => void;
}>;

export type OpenStepsChoice = 'kept' | 'finished';

export interface CompletionToastProps {
  nextDueText: string | null;
  canUndo: boolean;
  onUndo: () => void;
  onClose: () => void;
}
