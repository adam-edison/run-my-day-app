import type { z } from 'zod';

import { repeatDraftSchema } from '../task/repeat.domain';
import { type Due, type DueDraft, type Task, taskDraftSchema } from '../task/task.domain';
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
  return { date: due?.date ?? '', time: due?.time ?? '' };
}

export function keepUnsavedChange<Value>(draftValue: Value, savedValue: Value, newValue: Value) {
  return JSON.stringify(draftValue) === JSON.stringify(savedValue) ? newValue : draftValue;
}

export function hasTaskChanges(
  task: Task,
  { title, status, priority, notes, steps, due, repeat }: TaskDraft
): boolean {
  const savedSteps = task.steps.map(({ id, title: stepTitle, estimateSeconds }) => ({
    id,
    title: stepTitle,
    estimateSeconds,
  }));
  const draftSteps = toStepRequests(steps);
  const savedDue = toDueDraft(task.due);
  const draftRepeat = repeatDraftSchema.safeParse(repeat);
  const savedRepeat = draftRepeat.success ? task.repeat : repeat;
  const saved = JSON.stringify({
    title: task.title,
    status: task.status,
    priority: task.priority,
    notes: task.notes,
    steps: savedSteps,
    due: savedDue,
    repeat: savedRepeat,
  });
  const draft = JSON.stringify({
    title,
    status,
    priority,
    notes,
    steps: draftSteps,
    due,
    repeat: draftRepeat.data ?? null,
  });

  return saved !== draft;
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
    ...toRepeatErrors(issues),
  };
}

function toRepeatErrors(issues: z.core.$ZodIssue[]) {
  const repeatIssues = issues.filter(issue => issue.path[0] === 'repeat');
  const repeatEndsIssue = repeatIssues.find(issue => issue.path[1] === 'ends');
  const repeatIssue = repeatIssues.find(issue => issue.path[1] !== 'ends');
  return {
    repeatError: repeatIssue?.message ?? null,
    repeatEndsError: repeatEndsIssue?.message ?? null,
  };
}

function isDueIssue({ path }: z.core.$ZodIssue, field: keyof DueDraft): boolean {
  return path[0] === 'due' && path[1] === field;
}

function toStepMessage({ path, message }: z.core.$ZodIssue): string {
  const stepIndex = path[1];
  return typeof stepIndex === 'number' ? `Step ${stepIndex + 1}: ${message}` : message;
}
