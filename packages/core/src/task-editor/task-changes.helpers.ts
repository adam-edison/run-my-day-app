import type { z } from 'zod';

import { taskChangesSchema } from '../task/task.domain';
import { toStepRequests } from './step-draft.helpers';
import type { StepDraft } from './task-editor.domain';

export function parseTaskChanges(title: string, steps: StepDraft[]) {
  const stepRequests = toStepRequests(steps);
  return taskChangesSchema.safeParse({ title, steps: stepRequests });
}

export function toTaskChanges(title: string, steps: StepDraft[]) {
  const stepRequests = toStepRequests(steps);
  return taskChangesSchema.parse({ title, steps: stepRequests });
}

export function toTaskChangeErrors(issues: z.core.$ZodIssue[]) {
  const titleIssue = issues.find(issue => issue.path[0] === 'title');
  const stepIssues = issues.filter(issue => issue.path[0] === 'steps');
  const stepMessages = stepIssues.map(toStepMessage);

  return { titleError: titleIssue?.message ?? null, stepsError: stepMessages[0] ?? null };
}

function toStepMessage({ path, message }: z.core.$ZodIssue): string {
  const stepIndex = path[1];
  return typeof stepIndex === 'number' ? `Step ${stepIndex + 1}: ${message}` : message;
}
