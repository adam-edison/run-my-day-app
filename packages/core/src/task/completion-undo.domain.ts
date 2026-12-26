import { z } from 'zod';

import { type TaskProgress, taskProgressSchema } from './task-request.domain';
import type { Task } from './task.domain';

export const completionSchema = z.strictObject({
  before: taskProgressSchema,
  after: taskProgressSchema,
});

export type Completion = z.infer<typeof completionSchema>;

export type StepsProgress = TaskProgress['steps'];

export type CompletionUndoRefusal = 'taskLocked' | 'undoOutdated';

export type CompletionUndoResult =
  | {
      type: 'undone';
      task: Task;
      isReopened: boolean;
      changedStepIds: string[];
    }
  | { type: 'refused'; refusal: CompletionUndoRefusal };
