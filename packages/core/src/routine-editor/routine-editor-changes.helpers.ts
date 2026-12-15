import { assertEvent } from 'xstate';

import { toggleKey } from '../task-editor/task-editor-selection.helpers';
import { isTitleInvalid, readTitleError } from '../task/task-save.helpers';
import type { Task } from '../task/task.domain';
import { addEntryDraft, removeEntryDrafts } from './entry-draft.helpers';
import type {
  EntryDraft,
  RoutineEditorContext,
  RoutineEditorEffects,
  RoutineEditorEvent,
  RoutineEditorPieceInput,
} from './routine-editor.domain';

export function toNameChange({ context, event }: RoutineEditorPieceInput): RoutineEditorEvent {
  assertEvent(event, 'nameChanged');
  const draft = { ...context.draft, name: event.name };
  return { type: 'draftChanged', draft, timing: 'typed' };
}

export function toEntriesChange({ context, event }: RoutineEditorPieceInput): RoutineEditorEvent {
  assertEvent(event, 'entriesChanged');
  return toEntriesEvent(context, event.entries);
}

export function toRemovalChange({ context }: RoutineEditorPieceInput): RoutineEditorEvent {
  const entries = removeEntryDrafts(context.draft.entries, context.selectedKeys);
  return toEntriesEvent(context, entries);
}

export function toAddedTaskChange(
  effects: RoutineEditorEffects,
  { context, event }: RoutineEditorPieceInput
): RoutineEditorEvent {
  assertEvent(event, ['taskChosen', 'taskCreated']);
  const key = effects.createKey();
  const entries = addEntryDraft(context.draft.entries, event.task, key);
  return toEntriesEvent(context, entries);
}

export function toCreatedTaskContents({ context, event }: RoutineEditorPieceInput) {
  assertEvent(event, 'taskCreated');
  const tasks: Task[] = [...context.tasks, event.task];
  return { tasks, taskAddProblem: null };
}

export function toTaskAddProblemContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, ['taskCreateRefused', 'taskCreateUnconfirmed']);
  const taskAddProblem =
    event.type === 'taskCreateRefused'
      ? { type: 'refused' as const, rejection: event.rejection }
      : { type: 'unconfirmed' as const };
  return { taskAddProblem };
}

export function isNewTaskTitleInvalid({ event }: RoutineEditorPieceInput): boolean {
  assertEvent(event, 'newTaskRequested');
  return isTitleInvalid(event.title);
}

export function toInvalidTaskTitleContents({ event }: RoutineEditorPieceInput) {
  assertEvent(event, 'newTaskRequested');
  return { taskTitleError: readTitleError(event.title), taskAddProblem: null };
}

export function readNewTaskTitle({ event }: RoutineEditorPieceInput): string {
  assertEvent(event, 'newTaskRequested');
  return event.title;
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

function toEntriesEvent(context: RoutineEditorContext, entries: EntryDraft[]): RoutineEditorEvent {
  const draft = { ...context.draft, entries };
  return { type: 'draftChanged', draft, timing: 'tapped' };
}
