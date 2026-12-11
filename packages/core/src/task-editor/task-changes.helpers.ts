import type { z } from 'zod';

import { taskChangesSchema } from '../task/task.domain';
import { toStepRequests } from './step-draft.helpers';
import type { StepDraft } from './task-editor.domain';

export function parseTaskChanges(title: string, steps: StepDraft[]) {
  const stepRequests = toStepRequests(steps);
  return taskChangesSchema.safeParse({ title, steps: stepRequests });
}

export function toTaskChangeErrors(issues: z.core.$ZodIssue[]) {
  const titleIssue = issues.find(issue => issue.path[0] === 'title');
  const stepIssues = issues.filter(issue => issue.path[0] === 'steps' && issue.path[2] === 'title');
  const stepMessages = stepIssues.map(
    issue => `Enter a title for step ${Number(issue.path[1]) + 1}.`
  );

  return { titleError: titleIssue?.message ?? null, stepsError: stepMessages[0] ?? null };
}
