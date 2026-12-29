import type { ListDraftChange } from '../editor/list-draft.domain';
import type { Task } from '../task/task.domain';
import type {
  EntryDraft,
  RoutineDraft,
  RoutineFields,
  RoutineEditorContext,
  RoutineEditorEvent,
} from './routine-editor.domain';

export interface RoutineRecordedChange {
  previous: RoutineDraft;
  createdTask: Task | null;
}

export interface RoutineHistoryEntry {
  undo: ListDraftChange<EntryDraft, RoutineFields>;
  redo: ListDraftChange<EntryDraft, RoutineFields>;
  createdTask: Task | null;
}

export interface RoutineHistoryStep {
  contents: Pick<RoutineEditorContext, 'undoEntries' | 'redoEntries' | 'selectedKeys'>;
  events: RoutineEditorEvent[];
}

export interface RoutineHistoryStepInput {
  context: RoutineEditorContext;
  change: ListDraftChange<EntryDraft, RoutineFields>;
  history: Pick<RoutineEditorContext, 'undoEntries' | 'redoEntries'>;
  changes: RoutineEditorEvent[];
}
