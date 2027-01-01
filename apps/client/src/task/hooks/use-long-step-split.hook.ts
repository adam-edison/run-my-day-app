import type { Task } from '@run-my-day/core/task';
import type { StepPart, StepSplitError } from '@run-my-day/core/task-editor';
import type { TaskListPage } from '@run-my-day/core/task-screen';
import type { TooLongStep } from '@run-my-day/core/task-view';
import { useState } from 'react';

import type { OpenStepSplit } from '../step-split.domain';

export function useLongStepSplit(
  page: TaskListPage | null,
  splitStep: (task: Task, stepId: string, parts: StepPart[]) => StepSplitError[]
) {
  const [openSplit, setOpenSplit] = useState<OpenStepSplit | null>(null);

  return {
    open({ taskId, stepId }: TooLongStep): void {
      const task = page?.tasks.find(({ id }) => id === taskId);
      const step = task?.steps.find(({ id }) => id === stepId);

      if (task !== undefined && step !== undefined) {
        const { title, estimateSeconds } = step;
        setOpenSplit({ task, step: { key: stepId, title, estimateSeconds } });
      }
    },
    sheetProps: {
      step: openSplit?.step ?? null,
      onClose: () => setOpenSplit(null),
      onSplit(parts: StepPart[]): StepSplitError[] {
        if (openSplit === null) {
          return [];
        }

        const errors = splitStep(openSplit.task, openSplit.step.key, parts);

        if (errors.length === 0) {
          setOpenSplit(null);
        }

        return errors;
      },
    },
  };
}
