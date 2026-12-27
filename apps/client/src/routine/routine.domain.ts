import type { Routine } from '@run-my-day/core/routine';
import type { CapturedRoutine } from '@run-my-day/core/routine-capture';
import type { EntryContent, EntryDraft, EntryMode } from '@run-my-day/core/routine-editor';
import type { SaveStatus } from '@run-my-day/core/task-editor';
import type { PropsWithChildren, Ref } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

import type { UndoControls } from '../form/editor.domain';
import type { ViewElement } from '../layout/layout.domain';
import type { StartedRunPhase } from '../routine-run/routine-run.domain';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface RoutineApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export const pickShownMilliseconds = 400;

export interface RoutineCaptureInput {
  onCaptured: (routine: CapturedRoutine) => void;
  onUnconfirmed: () => void;
}

export interface RoutineAddFormProps {
  isShown: boolean;
  name: string;
  nameError: string | null;
  saveError: string | null;
  isSaving: boolean;
  onChangeName: (name: string) => void;
  onClear: () => void;
  onAdd: () => void;
  onAddAndOpen: () => void;
}

export type RoutineListView = 'loading' | 'loadFailed' | 'empty' | 'routines';

export interface RoutineListMessageProps {
  view: Exclude<RoutineListView, 'routines'>;
  onRetry: () => void;
}

export interface RoutineRunButtonProps {
  name: string;
  runPhase: StartedRunPhase;
  onPress: () => void;
}

export interface RoutineListRowProps {
  routine: Routine;
  runPhase: StartedRunPhase;
  isStriped: boolean;
  onOpenRun: (id: string) => void;
}

export interface RoutineEditorScreenProps {
  id: string;
  onDone: () => void;
}

export type RoutineTitleProps = PropsWithChildren<{
  name: string;
  nameError: string | null;
  reasons: (string | null)[];
  canEdit: boolean;
  onChangeName: (name: string) => void;
}>;

export interface RoutineTitleButtonProps {
  action: 'restore' | 'start' | 'open' | 'resume';
  isBusy: boolean;
  canPress: boolean;
  onPress: () => void;
}

export interface RoutineTitleActionProps {
  id: string;
  isArchived: boolean;
  canEdit: boolean;
  saveStatus: SaveStatus;
  isSettled: boolean;
  onRestore: () => void;
}

export type RoutineStartInput = Pick<RoutineTitleActionProps, 'id' | 'saveStatus' | 'isSettled'>;

export interface RoutineLastRunProps {
  text: string;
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

export interface EntryListProps {
  undoControls: UndoControls;
  entries: EntryDraft[];
  canEdit: boolean;
  entryMode: EntryMode;
  selectedKeys: string[];
  entryActions: EntryActions;
}

export interface EntryRowProps {
  entry: EntryDraft;
  index: number;
  canEdit: boolean;
  isSelected: boolean;
  onMoveEntry: (key: string, toIndex: number) => void;
  onToggleSelected: ((key: string) => void) | null;
}

export interface AddEntryOpenerProps {
  ref: Ref<ViewElement>;
  label: string;
  isOpen: boolean;
  canAdd: boolean;
  onPress: () => void;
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

export interface EntryRowLinkProps {
  entry: EntryDraft;
  onToggle: (() => void) | null;
}

export type AddOption = { create: string } | EntryContent;

export interface AddOptionText {
  kind: 'create' | 'task' | 'routine';
  id: string;
  name: string;
  caption: string;
}

export interface MatchHighlightInput {
  title: string;
  matches: EntryContent[];
  onChooseEntry: (content: EntryContent) => void;
  onSubmitTitle: () => void;
}

export interface ShownPickInput {
  error: string | null;
  onPick: (option: AddOption) => void;
  onClose: () => void;
}

export interface AddEntryPickerProps {
  routineName: string;
  title: string;
  titleError: string | null;
  saveError: string | null;
  editorError: string | null;
  matches: EntryContent[];
  canAdd: boolean;
  isAdding: boolean;
  onChangeTitle: (title: string) => void;
  onChooseEntry: (content: EntryContent) => void;
  onSubmitTitle: () => void;
  onClose: () => void;
}

export interface AddEntryFormProps extends Omit<AddEntryPickerProps, 'onClose'> {
  isPickerOpen: boolean;
  onOpenPicker: () => void;
  onClosePicker: () => void;
}

export type AddEntryFieldProps = Pick<
  AddEntryPickerProps,
  'title' | 'titleError' | 'saveError' | 'editorError' | 'canAdd' | 'isAdding' | 'onChangeTitle'
> & {
  listId: string;
  highlightedId: string | undefined;
  onKeyPress: (event: TextInputKeyPressEvent) => void;
  onSubmit: () => void;
};

export interface AddOptionGroup {
  label: string | null;
  options: AddOption[];
}

export interface AddOptionListProps {
  listId: string;
  options: AddOption[];
  highlightedId: string | undefined;
  isHoverShown: boolean;
  isDisabled: boolean;
  onPointerMove: () => void;
  onChoose: (option: AddOption) => void;
}

export interface AddOptionRowProps {
  option: AddOption;
  isHighlighted: boolean;
  isHoverShown: boolean;
  isDisabled: boolean;
  onPress: () => void;
}
