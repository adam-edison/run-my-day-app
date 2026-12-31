import { z } from 'zod';

import {
  groupTooLongMessage,
  repeatedStepMessage,
  stepNeededMessage,
  stepTooLongMessage,
  timeSpentTooLongMessage,
} from '../task/step-limits.domain';
import { groupNestedTooDeepMessage } from '../task/step-group-rules.helpers';
import type { TaskEditorRejection } from './task-editor-api.domain';

const issuePathPartSchema = z.union([z.string(), z.number()]);

const issueSchema = z.object({ message: z.string(), path: z.array(issuePathPartSchema) });

const refusalDataSchema = z.object({ issues: z.array(issueSchema) });

const stepListRefusals: Partial<Record<string, TaskEditorRejection>> = {
  [repeatedStepMessage]: 'repeatedStep',
  [stepNeededMessage]: 'lastStepDeleted',
};

export function toStepRefusals(data: unknown): TaskEditorRejection[] {
  const issues = refusalDataSchema.safeParse(data).data?.issues ?? [];
  return issues.flatMap(toStepRefusal);
}

function toStepRefusal({ message, path }: z.infer<typeof issueSchema>): TaskEditorRejection[] {
  const field = path.at(-1);

  const listRefusal = path.join('.') === 'steps' ? stepListRefusals[message] : undefined;

  if (listRefusal !== undefined) {
    return [listRefusal];
  }

  if (path[0] === 'due') {
    return ['repeatDoesNotFit'];
  }

  if (field === 'estimateSeconds' && message === stepTooLongMessage) {
    return ['stepTooLong'];
  }

  if (message === groupTooLongMessage) {
    return ['groupTooLong'];
  }

  if (message === groupNestedTooDeepMessage) {
    return ['groupNestedTooDeep'];
  }

  const isTimeSpentTooLong = field === 'timeSpentSeconds' && message === timeSpentTooLongMessage;
  return isTimeSpentTooLong ? ['timeSpentTooLong'] : [];
}
