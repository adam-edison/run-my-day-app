import type { PropsWithChildren, ReactElement, Ref } from 'react';

import type { ViewElement } from '../layout/layout.domain';
import type { UndoControls } from './editor.domain';

export interface RowSelectToggleProps {
  name: string;
  isSelected: boolean;
  height: number;
  onToggle: () => void;
}

export const dragHandleWidth = 28;

export interface RowDragHandleProps {
  name: string;
  height: number;
  isDraggable: boolean;
  isSortable?: boolean;
  onMove?: (offset: number) => void;
}

export interface EntryActions {
  moveEntry: (key: string, toIndex: number) => void;
  startDrag: () => void;
  endDrag: (key: string, toIndex: number) => void;
  startSelecting: () => void;
  stopSelecting: () => void;
  toggleEntry: (key: string) => void;
  selectAll: () => void;
  selectNone: () => void;
  removeSelected: () => void;
}

export interface SortableEntry {
  key: string;
}

export interface SortableEntryListProps<Entry extends SortableEntry> {
  label: string;
  entries: Entry[];
  canSort: boolean;
  entryActions: Pick<EntryActions, 'startDrag' | 'endDrag'>;
  renderEntry: (entry: Entry, index: number) => ReactElement;
}

export type SortableEntryRowProps = PropsWithChildren<{
  name: string;
  index: number;
  height: number;
  canEdit: boolean;
  isHandleShown?: boolean;
  isSelected: boolean;
  onMove: (toIndex: number) => void;
  onToggle: (() => void) | null;
}>;

export interface SelectionBarProps {
  label: string;
  removeLabel: string;
  undoControls: UndoControls | null;
  selectedCount: number;
  entryCount: number;
  canEdit: boolean;
  entryActions: EntryActions;
}

export interface SelectAllToggleProps {
  isAllSelected: boolean;
  canSelect: boolean;
  onSelectAll: () => void;
  onSelectNone: () => void;
}

export interface AddRowButtonProps {
  ref?: Ref<ViewElement>;
  label: string;
  isOpen: boolean;
  canAdd: boolean;
  onPress: () => void;
}

export interface InsertLineProps {
  label: string;
  onPress: () => void;
}
