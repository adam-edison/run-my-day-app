import type { z } from 'zod';

import { type Due, type DueDraft, taskDraftSchema } from '../task/task.domain';
import { toStepRequests } from './step-draft.helpers';
import type { TaskDraft } from './task-editor.domain';

export function parseTaskChanges({ steps, ...fields }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  return taskDraftSchema.safeParse({ ...fields, steps: stepRequests });
}

export function toTaskChanges({ steps, ...fields }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  return taskDraftSchema.parse({ ...fields, steps: stepRequests });
}

export function toDueDraft(due: Due | null): DueDraft {
  return { date: due?.date ?? '', time: due?.time ?? '', isOptional: due?.isOptional ?? false };
}

export function toTaskChangeErrors(issues: z.core.$ZodIssue[]) {
  const titleIssue = issues.find(issue => issue.path[0] === 'title');
  const notesIssue = issues.find(issue => issue.path[0] === 'notes');
  const stepIssues = issues.filter(issue => issue.path[0] === 'steps');
  const stepMessages = stepIssues.map(toStepMessage);
  const dueDateIssue = issues.find(issue => isDueIssue(issue, 'date'));
  const dueTimeIssue = issues.find(issue => isDueIssue(issue, 'time'));

  return {
    titleError: titleIssue?.message ?? null,
    notesError: notesIssue?.message ?? null,
    stepsError: stepMessages[0] ?? null,
    dueDateError: dueDateIssue?.message ?? null,
    dueTimeError: dueTimeIssue?.message ?? null,
  };
}

function isDueIssue({ path }: z.core.$ZodIssue, field: keyof DueDraft): boolean {
  return path[0] === 'due' && path[1] === field;
}

function toStepMessage({ path, message }: z.core.$ZodIssue): string {
  const stepIndex = path[1];
  return typeof stepIndex === 'number' ? `Step ${stepIndex + 1}: ${message}` : message;
}
