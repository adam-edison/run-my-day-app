import type { ListDraftChange } from '../editor/list-draft.domain';
import type { Task } from '../task/task.domain';
import type {
  EntryDraft,
  RoutineDraft,
  RoutineEditorContext,
  RoutineEditorEvent,
} from './routine-editor.domain';

export interface RoutineRecordedChange {
  previous: RoutineDraft;
  createdTask: Task | null;
}

export interface RoutineHistoryEntry {
  undo: ListDraftChange<EntryDraft>;
  redo: ListDraftChange<EntryDraft>;
  createdTask: Task | null;
}

export interface RoutineHistoryStep {
  contents: Pick<RoutineEditorContext, 'undoEntries' | 'redoEntries' | 'selectedKeys'>;
  events: RoutineEditorEvent[];
}

export interface RoutineHistoryStepInput {
  context: RoutineEditorContext;
  change: ListDraftChange<EntryDraft>;
  history: Pick<RoutineEditorContext, 'undoEntries' | 'redoEntries'>;
  changes: RoutineEditorEvent[];
}
