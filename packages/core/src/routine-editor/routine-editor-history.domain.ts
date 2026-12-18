import type {
  RoutineEditorContext,
  RoutineEditorEvent,
  RoutineHistoryEntry,
} from './routine-editor.domain';

export interface RoutineHistoryStep {
  contents: Pick<RoutineEditorContext, 'undoEntries' | 'redoEntries' | 'selectedKeys'>;
  events: RoutineEditorEvent[];
}

export interface RoutineHistoryStepInput {
  context: RoutineEditorContext;
  entry: RoutineHistoryEntry;
  history: Pick<RoutineEditorContext, 'undoEntries' | 'redoEntries'>;
  changes: RoutineEditorEvent[];
}
