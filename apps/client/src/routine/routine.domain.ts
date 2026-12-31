import type {
  CreateRoutineRequest,
  Routine,
  RoutineChangeRequest,
  RoutineIdRequest,
  RoutineRejection,
  SentRoutine,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type { CapturedRoutine } from '@run-my-day/core/routine-capture';
import type {
  EntryContent,
  EntryDraft,
  EntryMode,
  RoutineEditorRejection,
} from '@run-my-day/core/routine-editor';
import type { SaveStatus } from '@run-my-day/core/task-editor';
import type { Ref } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

import type { AddedName } from '../form/quick-add.domain';
import type { UndoControls } from '../form/editor.domain';
import type { EntryActions } from '../form/row-controls.domain';
import type { ViewElement } from '../layout/layout.domain';
import type { StartedRunPhase } from '../routine-run/routine-run.domain';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface RoutineApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type SentRoutineResult<
  Type extends string,
  Rejection extends string = RoutineEditorRejection,
> = { type: Type; routine: SentRoutine } | { type: 'rejected'; rejection: Rejection };

type RoutineSend<
  Request,
  Type extends string = 'saved',
  Rejection extends string = RoutineEditorRejection,
> = (request: Request, signal: AbortSignal) => Promise<SentRoutineResult<Type, Rejection>>;

export interface RoutineServerInterface {
  listRoutines(signal: AbortSignal): Promise<SentRoutine[]>;
  createRoutine: RoutineSend<CreateRoutineRequest, 'created', RoutineRejection>;
  getRoutine: RoutineSend<RoutineIdRequest, 'loaded'>;
  saveRoutine: RoutineSend<UpdateRoutineRequest>;
  archiveRoutine: RoutineSend<RoutineChangeRequest>;
  restoreRoutine: RoutineSend<RoutineChangeRequest>;
}

export const pickShownMilliseconds = 400;

export interface RoutineCaptureInput {
  added: AddedName;
  onCaptured: (routine: CapturedRoutine) => void;
  onUnconfirmed: () => void;
}

export interface RoutineAddFormProps {
  isShown: boolean;
  name: string;
  nameError: string | null;
  saveError: string | null;
  isSaving: boolean;
  addedName: string | null;
  onChangeName: (name: string) => void;
  onClose: () => void;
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

export interface RoutineTitleActionProps {
  id: string;
  isArchived: boolean;
  canEdit: boolean;
  saveStatus: SaveStatus;
  isSettled: boolean;
  onRestore: () => void;
}

export interface RoutineLastRunProps {
  text: string;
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

export interface EntryRowLinkProps {
  entry: EntryDraft;
  onToggle: (() => void) | null;
}

export type AddOption = { create: string } | EntryContent;

export type EntryKind = 'task' | 'routine' | 'view';

export interface AddOptionText {
  kind: 'create' | EntryKind;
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
  addedName: string | null;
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
  | 'title'
  | 'titleError'
  | 'saveError'
  | 'editorError'
  | 'canAdd'
  | 'isAdding'
  | 'addedName'
  | 'onChangeTitle'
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
