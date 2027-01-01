import type { EntryListEvent } from '@run-my-day/core/editor';
import type { ComponentType, PropsWithChildren, ReactElement, Ref } from 'react';

import { cardPadding, type ViewElement } from '../layout/layout.domain';
import type { UndoControls } from './editor.domain';
import type { IconProps } from './form.domain';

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
  onIndent?: (levels: number) => void;
}

export type MoveEvent = Extract<
  EntryListEvent,
  { type: 'entryMoved' | 'dragStarted' | 'dragEnded' }
>;

export interface MoveActions {
  moveEntry: (key: string, toIndex: number) => void;
  startDrag: () => void;
  endDrag: (key: string, toIndex: number) => void;
}

export interface ArchiveActions {
  requestArchive: () => void;
  cancelArchive: () => void;
  confirmArchive: () => void;
  restore: () => void;
}

export interface EntryActions extends MoveActions {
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
  entryActions: Omit<MoveActions, 'moveEntry'>;
  renderEntry: (entry: Entry, index: number) => ReactElement;
}

export type SortableEntryRowProps = PropsWithChildren<{
  name: string;
  index: number;
  height: number;
  canEdit: boolean;
  isHandleShown?: boolean;
  isSelected: boolean;
  isCurrent?: boolean;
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

export interface EntryRowContentsProps {
  icon: ComponentType<IconProps>;
  name: string;
  warning?: string | null;
  text: string;
  isQuiet?: boolean;
}

export const entryRowContentsStyle = {
  flex: 1,
  minWidth: 0,
  alignSelf: 'stretch',
  flexDirection: 'row',
  alignItems: 'center',
  gap: 9,
  paddingVertical: 5,
  paddingRight: cardPadding,
} as const;

export interface AddRowButtonProps {
  ref?: Ref<ViewElement>;
  label: string;
  isOpen?: boolean;
  canAdd: boolean;
  onPress: () => void;
}

export interface InsertLineProps {
  label: string;
  onPress: () => void;
}
