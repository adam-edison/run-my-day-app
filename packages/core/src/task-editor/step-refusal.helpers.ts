import { z } from 'zod';

import type { TaskEditorRejection } from './task-editor.domain';

const issuePathPartSchema = z.union([z.string(), z.number()]);

const issueSchema = z.object({ path: z.array(issuePathPartSchema) });

const refusalDataSchema = z.object({ issues: z.array(issueSchema) });

export function toStepRefusals(data: unknown): TaskEditorRejection[] {
  const issues = refusalDataSchema.safeParse(data).data?.issues ?? [];
  return issues.flatMap(toStepRefusal);
}

function toStepRefusal({ path }: z.infer<typeof issueSchema>): TaskEditorRejection[] {
  const field = path.at(-1);

  if (path.join('.') === 'steps') {
    return ['repeatedStep'];
  }

  if (field === 'estimateSeconds') {
    return ['stepTooLong'];
  }

  return field === 'timeSpentSeconds' ? ['timeSpentTooLong'] : [];
}
