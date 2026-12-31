import { assertEvent, or, stateIn } from 'xstate';

import { hasTagChanges } from '../label/label-references.helpers';
import { rebaseDrafts, settleSentDraft } from '../editor/draft-rebase.helpers';
import { toTaskProgress } from '../task/task-progress.helpers';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import { type Due, dueDraftSchema, type Task } from '../task/task.domain';
import { parseTaskChanges, toTaskChangeErrors, toTaskChanges } from './task-changes.helpers';
import type { TaskDraftChange } from './task-draft-changes.domain';
import {
  hasDraftChange,
  keepTypedText,
  mergeDrafts,
  toDraftChange,
  toTaskDraft,
} from './task-draft-changes.helpers';
import {
  noFieldErrors,
  type Postponement,
  type TaskDraft,
  type TaskEditorContext,
  type TaskEditorPieceInput,
} from './task-editor.domain';
import { hasStepChanges } from '../task/step-changes.helpers';

export const isHolding = or([
  stateIn('#taskEditor.open.steps.dragging'),
  stateIn('#taskEditor.open.steps.selecting'),
]);

export function isNothingUnsent({ context }: TaskEditorPieceInput): boolean {
  const change = toSendableChange(context.savedDraft, context.draft);
  return context.sentDraft === null && !hasDraftChange(change);
}

export function hasHeldRefresh({ context }: TaskEditorPieceInput): boolean {
  return context.heldTask !== null;
}

export function toMergedContents(context: TaskEditorContext, task: Task) {
  const drafts = toRebasedDrafts(context, task);
  return {
    ...drafts,
    savedProgress: toTaskProgress(task),
    heldTask: null,
    undoRepeatRemoval: task.repeat === null && context.undoRepeatRemoval,
  };
}

export function toRefreshedContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'itemRefreshed');
  const merged = toMergedContents(context, event.task);
  const errors = toUnsentErrors(merged);
  return { ...merged, ...errors };
}

export function toHeldContents({ event }: TaskEditorPieceInput) {
  assertEvent(event, 'itemRefreshed');
  return { heldTask: event.task };
}

export function toHeldRefreshEvent({ context }: TaskEditorPieceInput) {
  if (context.heldTask === null) {
    throw new Error('Only a refresh that waited can be shown.');
  }

  return { type: 'itemRefreshed' as const, task: context.heldTask };
}

export function toSavedContents({ context, event }: TaskEditorPieceInput) {
  assertEvent(event, 'saved');
  const { task } = event.savedTask;
  const editEventId = event.savedTask.editEventId ?? context.editEventId;
  const postponements = toPostponements(context, task);
  const settled = { editEventId, postponements, retryCount: 0, rejection: null };

  if (context.heldTask !== null) {
    const drafts = settleSentDraft(context);
    return { ...drafts, ...settled, heldTask: task, savedProgress: toTaskProgress(task) };
  }

  const merged = toMergedContents(context, task);
  const drafts = settleSentDraft(merged);
  return { ...merged, ...drafts, ...settled };
}

export function toSendingContents({ context }: TaskEditorPieceInput) {
  return { sentDraft: context.sentDraft ?? context.draft };
}

export function toSaveRequest({ context }: TaskEditorPieceInput): UpdateTaskRequest {
  const sent = context.sentDraft ?? context.draft;
  const { fields, tagChanges, stepChanges } = toSendableChange(context.savedDraft, sent);
  const values = toTaskChanges(sent);
  const names = Object.keys(fields) as (keyof typeof fields)[];
  const pairs = names.map(name => [name, values[name]] as const);
  const isRemovalUndone = context.undoRepeatRemoval && 'repeat' in fields;
  return {
    id: context.taskId,
    ...(Object.fromEntries(pairs) as Partial<UpdateTaskRequest>),
    ...(hasTagChanges(tagChanges) ? { tagChanges } : {}),
    ...(hasStepChanges(stepChanges) ? { stepChanges } : {}),
    ...(isRemovalUndone ? { undoRepeatRemoval: true as const } : {}),
    ...(context.isDueUndone && 'due' in fields ? toPostponeUndo(context, sent) : {}),
    editEventId: context.editEventId,
  };
}

function toPostponeUndo(
  { savedDraft, postponements }: TaskEditorContext,
  sent: TaskDraft
): Pick<UpdateTaskRequest, 'postponeChange'> {
  const from = toDraftPostponedDay(sent);
  const to = toDraftPostponedDay(savedDraft);
  return { postponeChange: findPostponementIndex(postponements, { from, to }) === -1 ? 0 : -1 };
}

function toPostponements(
  { savedDraft, savedProgress, postponements }: TaskEditorContext,
  task: Task
): Postponement[] {
  const change = (task.postponeCount ?? 0) - (savedProgress.postponeCount ?? 0);
  const dayBefore = toDraftPostponedDay(savedDraft);
  const dayAfter = toPostponedDay(task.due);

  if (change > 0) {
    return [...postponements, { from: dayBefore, to: dayAfter }];
  }

  const undone = { from: dayAfter, to: dayBefore };
  const undoneIndex = change < 0 ? findPostponementIndex(postponements, undone) : -1;
  return postponements.filter((_, index) => index !== undoneIndex);
}

function toDraftPostponedDay(draft: TaskDraft): string {
  const due = dueDraftSchema.parse(draft.due);
  return toPostponedDay(due);
}

function toPostponedDay(due: Due | null): string {
  if (due === null) {
    return '';
  }

  const { date, time, timeZone } = due;
  return timeZone === undefined ? date : `${date} ${time} ${timeZone}`;
}

function findPostponementIndex(postponements: Postponement[], { from, to }: Postponement): number {
  return postponements.findIndex(
    postponement => postponement.from === from && postponement.to === to
  );
}

function toRebasedDrafts(context: TaskEditorContext, task: Task) {
  const saved = toTaskDraft(task);
  const latest = keepTypedText(saved, context.savedDraft);
  return rebaseDrafts(context, latest, mergeDrafts);
}

function toUnsentErrors({ savedDraft, draft }: Pick<TaskEditorContext, 'savedDraft' | 'draft'>) {
  const change = toDraftChange(savedDraft, draft);

  if (!hasDraftChange(change)) {
    return noFieldErrors;
  }

  const issues = parseTaskChanges(draft).error?.issues ?? [];
  return toTaskChangeErrors(issues);
}

function toSendableChange(saved: TaskDraft, sent: TaskDraft): TaskDraftChange {
  const { fields, ...listChanges } = toDraftChange(saved, sent);
  const { status, ...others } = fields;
  const isChosen = status !== undefined && status !== 'done';
  return { fields: isChosen ? { ...others, status } : others, ...listChanges };
}
