import type { Routine } from '@run-my-day/core/routine';
import type { EntryContent, EntryDraft } from '@run-my-day/core/routine-editor';
import type { Task } from '@run-my-day/core/task';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface RoutineApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type OpenChoice = 'task' | 'routine' | null;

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

interface EntryActions {
  onMoveEntry: (key: string, toIndex: number) => void;
  onRemoveEntry: (key: string) => void;
}

export interface EntryListProps extends EntryActions {
  entries: EntryDraft[];
  tasks: Task[];
  routines: Routine[];
  canEdit: boolean;
  onAddEntry: (content: EntryContent) => void;
  onChangeEntryLoopCount: (key: string, loopCount: number) => void;
}

export interface EntryRowProps extends EntryActions {
  entry: EntryDraft;
  index: number;
  entryCount: number;
  canEdit: boolean;
  onOpenLoopCount: (key: string) => void;
}

export interface EntryLoopButtonProps {
  title: string;
  loopCount: number;
  canEdit: boolean;
  onPress: () => void;
}

export interface EntryLoopCountDialogProps {
  onChoose: (loopCount: number) => void;
  onClose: () => void;
}

export interface ChoiceDialogProps<Choice> {
  title: string;
  emptyMessage: string;
  listLabel: string;
  choices: Choice[];
  toChoiceTitle: (choice: Choice) => string;
  onChoose: (choice: Choice) => void;
  onClose: () => void;
}
