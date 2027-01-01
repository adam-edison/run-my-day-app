import type { z } from 'zod';

import { groupTooLongMessage, taskTooLongMessage } from '../task/step-limits.domain';
import { isTaskTooLong } from '../task/task-estimate.helpers';
import { type Due, type DueDraft } from '../task/task.domain';
import { taskDraftSchema } from '../task/task-request.domain';
import { toEstimatedGroups, toGroupRequests, toStepRequests } from './step-draft.helpers';
import type { TaskDraft } from './task-editor.domain';

export function parseTaskChanges({ steps, groups, ...fields }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  const groupRequests = toGroupRequests(groups);
  return taskDraftSchema.safeParse({ ...fields, groups: groupRequests, steps: stepRequests });
}

export function toTaskChanges({ steps, groups, ...fields }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  const groupRequests = toGroupRequests(groups);
  return taskDraftSchema.parse({ ...fields, groups: groupRequests, steps: stepRequests });
}

export function toDueDraft(due: Due | null): DueDraft {
  if (due === null) {
    return { date: '', time: '', isOptional: false };
  }

  return { ...due, time: due.time ?? '' };
}

export function toTaskChangeErrors(issues: z.core.$ZodIssue[]) {
  const titleIssue = issues.find(issue => issue.path[0] === 'title');
  const notesIssue = issues.find(issue => issue.path[0] === 'notes');
  const stepIssues = issues.filter(({ path }) => path[0] === 'steps' || path[0] === 'groups');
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

export function toStepAddErrors(draft: TaskDraft): string[] {
  const issues = parseTaskChanges(draft).error?.issues ?? [];
  const { stepsError } = toTaskChangeErrors(issues);
  const errors = stepsError === null ? [] : [stepsError];
  const groups = toEstimatedGroups(draft.groups);
  return isTaskTooLong(draft.steps, groups) ? [...errors, taskTooLongMessage] : errors;
}

export function toLengthErrors(draft: TaskDraft): string[] {
  const issues = parseTaskChanges(draft).error?.issues ?? [];
  const messages = issues.map(({ message }) => message);
  const groupErrors = messages.filter(message => message === groupTooLongMessage);
  const groups = toEstimatedGroups(draft.groups);
  return isTaskTooLong(draft.steps, groups) ? [...groupErrors, taskTooLongMessage] : groupErrors;
}

function isDueIssue({ path }: z.core.$ZodIssue, field: keyof DueDraft): boolean {
  return path[0] === 'due' && path[1] === field;
}

function toStepMessage({ path, message }: z.core.$ZodIssue): string {
  const [list, index] = path;
  const isAboutStep = list === 'steps' && typeof index === 'number';
  return isAboutStep ? `Step ${index + 1}: ${message}` : message;
}
