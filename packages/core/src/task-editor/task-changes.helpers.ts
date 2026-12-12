import type { z } from 'zod';

import { type Due, type DueDraft, taskDraftSchema } from '../task/task.domain';
import { toStepRequests } from './step-draft.helpers';
import type { TaskDraft } from './task-editor.domain';

export function parseTaskChanges({ title, status, steps, due, repeat }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  return taskDraftSchema.safeParse({ title, status, steps: stepRequests, due, repeat });
}

export function toTaskChanges({ title, status, steps, due, repeat }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  return taskDraftSchema.parse({ title, status, steps: stepRequests, due, repeat });
}

export function toDueDraft(due: Due | null): DueDraft {
  return { date: due?.date ?? '', time: due?.time ?? '' };
}

export function toTaskChangeErrors(issues: z.core.$ZodIssue[]) {
  const titleIssue = issues.find(issue => issue.path[0] === 'title');
  const stepIssues = issues.filter(issue => issue.path[0] === 'steps');
  const stepMessages = stepIssues.map(toStepMessage);
  const dueDateIssue = issues.find(issue => isDueIssue(issue, 'date'));
  const dueTimeIssue = issues.find(issue => isDueIssue(issue, 'time'));
  const repeatIssue = issues.find(issue => issue.path[0] === 'repeat');

  return {
    titleError: titleIssue?.message ?? null,
    stepsError: stepMessages[0] ?? null,
    dueDateError: dueDateIssue?.message ?? null,
    dueTimeError: dueTimeIssue?.message ?? null,
    repeatError: repeatIssue?.message ?? null,
  };
}

function isDueIssue({ path }: z.core.$ZodIssue, field: keyof DueDraft): boolean {
  return path[0] === 'due' && path[1] === field;
}

function toStepMessage({ path, message }: z.core.$ZodIssue): string {
  const stepIndex = path[1];
  return typeof stepIndex === 'number' ? `Step ${stepIndex + 1}: ${message}` : message;
}
