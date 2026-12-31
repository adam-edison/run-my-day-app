import { assertEvent } from 'xstate';

import { moveKeyedDraft, removeKeyedDrafts, toggleKey } from '../editor/keyed-draft.helpers';
import { toDayAndTimeHistory, toUserDate } from '../day-and-time/user-date.helpers';
import { toPresetRepeat } from '../task/repeat-preset.helpers';
import {
  isTitleInvalid,
  mergeTask,
  readTitleError,
  toRetryRequest,
} from '../task/task-save.helpers';
import { type Task, taskTitleSchema } from '../task/task.domain';
import type { CreateTaskInput } from '../task/task-create.domain';
import { addEntryDraft, refreshEntryDrafts } from './entry-draft.helpers';
import { mergeRoutineDrafts } from './routine-draft-merge.helpers';
import type {
  ChosenEntryEvent,
  EntryContent,
  EntryDraft,
  RoutineEditorContext,
  RoutineEditorEffects,
  RoutineEditorEvent,
  RoutineEditorPieceInput,
} from './routine-editor.domain';

export function toNameChange({ context, event }: RoutineEditorPieceInput): RoutineEditorEvent {
  assertEvent(event, 'nameChanged');
  const draft = { ...context.draft, name: event.name };
  const recorded = { previous: context.draft, createdTask: null };
  return { type: 'draftChanged', draft, timing: 'typed', recorded };
}

export function toAnnouncementsChange({
  context,
  event,
}: RoutineEditorPieceInput): RoutineEditorEvent {
  assertEvent(event, 'announcementsChanged');
  const draft = { ...context.draft, ...event.announcements };
  const recorded = { previous: context.draft, createdTask: null };
  return { type: 'draftChanged', draft, timing: 'tapped', recorded };
}

export function toRestoredChange({ context, event }: RoutineEditorPieceInput): RoutineEditorEvent {
  assertEvent(event, 'draftRestored');
  const draft = mergeRoutineDrafts(event.saved, event.draft, context.draft);
  return { type: 'draftChanged', draft, timing: 'tapped', recorded: null };
}

export function toMoveChange({ context, event }: RoutineEditorPieceInput): RoutineEditorEvent {
  assertEvent(event, 'entryMoved');
  const entries = moveKeyedDraft(context.draft.entries, event.key, event.toIndex);
  return toEntriesEvent(context, entries);
}

export function toRemovalChange({ context }: RoutineEditorPieceInput): RoutineEditorEvent {
  const entries = removeKeyedDrafts(context.draft.entries, context.selectedKeys);
  return toEntriesEvent(context, entries);
}

export function toAddedEntryChange(
  effects: RoutineEditorEffects,
  { context, event }: RoutineEditorPieceInput
): RoutineEditorEvent {
  assertEvent(event, ['taskChosen', 'taskCreated', 'routineChosen', 'viewChosen']);
  const key = effects.createKey();
  const content = toChosenContent(event);
  const entries = addEntryDraft(context.draft.entries, content, key);
  const createdTask = event.type === 'taskCreated' ? event.task : null;
  return toEntriesEvent(context, entries, createdTask);
}

export function toCreatedTaskContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'taskCreated');
  const tasks = mergeTask(context.tasks, event.task);
  return { tasks, taskAddProblem: null, unconfirmedTaskRequest: null };
}

export function toSettledUnconfirmedTask({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'taskChosen');
  const { unconfirmedTaskRequest } = context;
  const isSettled = unconfirmedTaskRequest?.title === event.task.title;
  return { unconfirmedTaskRequest: isSettled ? null : unconfirmedTaskRequest };
}

export function toRefreshedContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'tasksRefreshed');
  const { tasks, routines, views, dayAndTimeHistory } = event;
  const entries = refreshEntryDrafts(context.draft.entries, event);
  return { draft: { ...context.draft, entries }, tasks, routines, views, dayAndTimeHistory };
}

export function toResaveAfterMissingTask({
  context,
  event,
}: RoutineEditorPieceInput): RoutineEditorEvent[] {
  assertEvent(event, 'tasksRefreshed');
  const entries = refreshEntryDrafts(context.draft.entries, event);
  const hasDroppedEntry = entries.length < context.draft.entries.length;
  return context.rejection === 'entryMissing' && hasDroppedEntry
    ? [
        {
          type: 'draftChanged',
          draft: { ...context.draft, entries },
          timing: 'tapped',
          recorded: null,
        },
      ]
    : [];
}

export function toTaskAddProblemContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'taskCreateRefused');
  const taskAddProblem = { type: 'refused' as const, rejection: event.rejection };
  return { taskAddProblem, isTaskPending: false };
}

export function toUnconfirmedTaskContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'taskCreateUnconfirmed');
  const taskAddProblem = { type: 'unconfirmed' as const };
  return { taskAddProblem, unconfirmedTaskRequest: event.request, isTaskPending: false };
}

export function isNewTaskTitleInvalid({ event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'newTaskRequested');
  return isTitleInvalid(event.title);
}

export function toInvalidTaskTitleContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'newTaskRequested');
  return { taskTitleError: readTitleError(event.title), taskAddProblem: null };
}

export function toNewTaskRequest(
  effects: RoutineEditorEffects,
  { context, event }: RoutineEditorPieceInput
): CreateTaskInput {
  assertEvent(event, 'newTaskRequested');
  const deviceTimeZone = effects.readDeviceTimeZone();
  const history = toDayAndTimeHistory(context.dayAndTimeHistory, deviceTimeZone);
  const now = effects.readNow();
  const today = toUserDate(history, now);
  const { repeat } = toPresetRepeat({ preset: 'daily', dueDate: today, repeat: null });
  const due = { date: today, time: null, isOptional: false };
  const title = taskTitleSchema.parse(event.title);
  const request = { title, due, repeat, operationId: event.operationId };
  return toRetryRequest(context.unconfirmedTaskRequest, request);
}

export function toToggledSelection({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'entryToggled');
  const selectedKeys = toggleKey(context.selectedKeys, event.key);
  return { selectedKeys };
}

export function toAllSelected({ context }: RoutineEditorPieceInput) {
  const selectedKeys = context.draft.entries.map(entry => entry.key);
  return { selectedKeys };
}

function toChosenContent(event: ChosenEntryEvent): EntryContent {
  if (event.type === 'viewChosen') {
    return { view: event.view };
  }

  return event.type === 'routineChosen' ? { routine: event.routine } : { task: event.task };
}

function toEntriesEvent(
  context: RoutineEditorContext,
  entries: EntryDraft[],
  createdTask: Task | null = null
): RoutineEditorEvent {
  const draft = { ...context.draft, entries };
  const recorded = { previous: context.draft, createdTask };
  return { type: 'draftChanged', draft, timing: 'tapped', recorded };
}
