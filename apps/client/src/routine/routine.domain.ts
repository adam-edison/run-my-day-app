import type { Routine } from '@run-my-day/core/routine';
import type { EntryContent, EntryDraft, EntryMode } from '@run-my-day/core/routine-editor';
import type { ReactNode } from 'react';

import type { UndoControls } from '../form/editor.domain';
import type { TaskSummary } from '../task/task.domain';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface RoutineApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type RoutineListView = 'loading' | 'loadFailed' | 'empty' | 'routines';

export interface RoutineListProps {
  view: RoutineListView;
  routines: Routine[];
  onRetry: () => void;
}

export interface RoutineItemsProps {
  routines: Routine[];
}

export interface RoutineEditorScreenProps {
  id: string;
  onDone: () => void;
}

export interface EntryActions {
  moveEntry: (key: string, toIndex: number) => void;
  startSelecting: () => void;
  stopSelecting: () => void;
  toggleEntry: (key: string) => void;
  selectAll: () => void;
  selectNone: () => void;
  removeSelected: () => void;
}

export type EntryItem = { entry: EntryDraft } & ({ task: TaskSummary } | { routine: Routine });

export interface EntryListProps {
  undoControls: UndoControls;
  entries: EntryItem[];
  entriesError: string | null;
  canEdit: boolean;
  entryMode: EntryMode;
  selectedKeys: string[];
  entryActions: EntryActions;
}

export interface EntryRowProps {
  item: EntryItem;
  index: number;
  canEdit: boolean;
  isSelected: boolean;
  onMoveEntry: (key: string, toIndex: number) => void;
  onToggleSelected: ((key: string) => void) | null;
}

export interface RoutineEditorBarProps {
  undoControls: UndoControls;
  canEdit: boolean;
  onSelect: () => void;
}

export interface EntrySelectionBarProps {
  undoControls: UndoControls;
  selectedCount: number;
  entryCount: number;
  canEdit: boolean;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onRemove: () => void;
  onDone: () => void;
}

export interface IncludedRoutineRowProps {
  routine: Routine;
  leading: ReactNode;
  isLinkDisabled: boolean;
}

export interface MatchHighlightInput {
  matches: EntryContent[];
  onChooseEntry: (content: EntryContent) => void;
  onSubmitTitle: () => void;
}

export interface AddEntryFormProps {
  title: string;
  titleError: string | null;
  saveError: string | null;
  matches: EntryContent[];
  canAdd: boolean;
  isAdding: boolean;
  onChangeTitle: (title: string) => void;
  onChooseEntry: (content: EntryContent) => void;
  onSubmitTitle: () => void;
  onFocusField: () => void;
}
