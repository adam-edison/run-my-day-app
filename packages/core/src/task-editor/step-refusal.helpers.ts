import { z } from 'zod';

import {
  groupTooLongMessage,
  repeatedStepMessage,
  stepTooLongMessage,
  timeSpentTooLongMessage,
} from '../task/step-limits.domain';
import type { TaskEditorRejection } from './task-editor.domain';

const issuePathPartSchema = z.union([z.string(), z.number()]);

const issueSchema = z.object({ message: z.string(), path: z.array(issuePathPartSchema) });

const refusalDataSchema = z.object({ issues: z.array(issueSchema) });

export function toStepRefusals(data: unknown): TaskEditorRejection[] {
  const issues = refusalDataSchema.safeParse(data).data?.issues ?? [];
  return issues.flatMap(toStepRefusal);
}

function toStepRefusal({ message, path }: z.infer<typeof issueSchema>): TaskEditorRejection[] {
  const field = path.at(-1);

  if (path.join('.') === 'steps' && message === repeatedStepMessage) {
    return ['repeatedStep'];
  }

  if (field === 'estimateSeconds' && message === stepTooLongMessage) {
    return ['stepTooLong'];
  }

  if (message === groupTooLongMessage) {
    return ['groupTooLong'];
  }

  const isTimeSpentTooLong = field === 'timeSpentSeconds' && message === timeSpentTooLongMessage;
  return isTimeSpentTooLong ? ['timeSpentTooLong'] : [];
}
