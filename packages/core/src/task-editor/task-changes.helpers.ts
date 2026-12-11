import type { z } from 'zod';

import { type Task, taskChangesSchema } from '../task/task.domain';
import { toStepRequests } from './step-draft.helpers';
import type { TaskDraft } from './task-editor.domain';

export function parseTaskChanges({ title, status, priority, steps }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  return taskChangesSchema.safeParse({ title, status, priority, steps: stepRequests });
}

export function toTaskChanges({ title, status, priority, steps }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  return taskChangesSchema.parse({ title, status, priority, steps: stepRequests });
}

export function hasTaskChanges(task: Task, { title, status, priority, steps }: TaskDraft): boolean {
  const savedSteps = task.steps.map(({ id, title: stepTitle, estimateSeconds, loopCount }) => ({
    id,
    title: stepTitle,
    estimateSeconds,
    loopCount,
  }));
  const draftSteps = toStepRequests(steps);
  const saved = JSON.stringify({
    title: task.title,
    status: task.status,
    priority: task.priority,
    steps: savedSteps,
  });
  const draft = JSON.stringify({ title, status, priority, steps: draftSteps });

  return saved !== draft;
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
