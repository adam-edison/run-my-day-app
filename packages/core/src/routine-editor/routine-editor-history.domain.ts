import type { Task } from '../task/task.domain';
import type {
  RoutineDraft,
  RoutineDraftChange,
  RoutineEditorContext,
  RoutineEditorEvent,
} from './routine-editor.domain';

export interface RoutineRecordedChange {
  previous: RoutineDraft;
  createdTask: Task | null;
}

export interface RoutineHistoryEntry {
  undo: RoutineDraftChange;
  redo: RoutineDraftChange;
  createdTask: Task | null;
}

export interface RoutineHistoryStep {
  contents: Pick<RoutineEditorContext, 'undoEntries' | 'redoEntries' | 'selectedKeys'>;
  events: RoutineEditorEvent[];
}

export interface RoutineHistoryStepInput {
  context: RoutineEditorContext;
  change: RoutineDraftChange;
  history: Pick<RoutineEditorContext, 'undoEntries' | 'redoEntries'>;
  changes: RoutineEditorEvent[];
}
