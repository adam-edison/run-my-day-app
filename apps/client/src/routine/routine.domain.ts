import type { Playlist } from '@run-my-day/core/playlist';
import type { RoutineMusic } from '@run-my-day/core/run-music';
import type {
  CreateRoutineRequest,
  Routine,
  RoutineChangeRequest,
  RoutineIdRequest,
  RoutineRejection,
  RoutineSettings,
  SentRoutine,
  UpdateRoutineRequest,
} from '@run-my-day/core/routine';
import type {
  EntryContent,
  EntryDraft,
  EntryMode,
  RoutineEditorRejection,
} from '@run-my-day/core/routine-editor';
import type { SaveStatus } from '@run-my-day/core/task-editor';
import type { PropsWithChildren } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

import type { UndoControls } from '../form/editor.domain';
import type { EntryActions } from '../form/row-controls.domain';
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
  isHighlighted: boolean;
  onOpenRun: (id: string) => void;
}

export interface RoutineEditorProviderProps extends PropsWithChildren {
  id: string;
  onDone: () => void;
}

export interface RoutineEditorScreenProps {
  id: string;
  onDone: () => void;
  onOpenSettings: () => void;
  onOpenMusic: () => void;
}

export interface RoutineMusicRowProps {
  music: RoutineMusic | undefined;
  canEdit: boolean;
  onPress: () => void;
}

export interface RoutineMusicScreenProps {
  onBack: () => void;
  onOpenChoice: () => void;
}

export interface RoutineMusicSoundProps {
  settings: RoutineSettings;
  canEdit: boolean;
  onChange: (settings: RoutineSettings) => void;
}

export interface RoutinePlaylistProps {
  id: string;
  name: string;
  playlist: Playlist | undefined;
  canEdit: boolean;
  onRemove: () => void;
}

export interface RoutineSettingsScreenProps {
  onBack: () => void;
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
