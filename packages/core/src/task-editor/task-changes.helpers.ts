import type { z } from 'zod';

import { type Task, taskChangesSchema } from '../task/task.domain';
import { toGroupRequests, toStepListDraft } from './group-draft.helpers';
import { toStepRequests } from './step-draft.helpers';
import type { TaskDraft } from './task-editor.domain';

export function parseTaskChanges(draft: TaskDraft) {
  const request = toChangesRequest(draft);
  return taskChangesSchema.safeParse(request);
}

export function toTaskChanges(draft: TaskDraft) {
  const request = toChangesRequest(draft);
  return taskChangesSchema.parse(request);
}

export function hasTaskChanges(task: Task, draft: TaskDraft): boolean {
  const savedStepList = toStepListDraft(task);
  const savedDraft = {
    title: task.title,
    status: task.status,
    priority: task.priority,
    ...savedStepList,
  };
  const savedRequest = toChangesRequest(savedDraft);
  const draftRequest = toChangesRequest(draft);

  return JSON.stringify(savedRequest) !== JSON.stringify(draftRequest);
}

export function toTaskChangeErrors(issues: z.core.$ZodIssue[]) {
  const titleIssue = issues.find(issue => issue.path[0] === 'title');
  const stepIssues = issues.filter(
    issue => issue.path[0] === 'steps' || issue.path[0] === 'groups'
  );
  const stepMessages = stepIssues.map(toStepMessage);

  return { titleError: titleIssue?.message ?? null, stepsError: stepMessages[0] ?? null };
}

function toChangesRequest({ title, status, priority, steps, groups }: TaskDraft) {
  const stepRequests = toStepRequests(steps);
  const groupRequests = toGroupRequests({ steps, groups });
  return { title, status, priority, steps: stepRequests, groups: groupRequests };
}

function toStepMessage({ path, message }: z.core.$ZodIssue): string {
  const [field, index] = path;
  const label = field === 'steps' ? 'Step' : 'Group';
  return typeof index === 'number' ? `${label} ${index + 1}: ${message}` : message;
}
