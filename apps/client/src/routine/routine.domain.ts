import type { Routine } from '@run-my-day/core/routine';
import type { EntryDraft } from '@run-my-day/core/routine-editor';
import type { Task } from '@run-my-day/core/task';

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

interface EntryActions {
  onMoveEntry: (key: string, toIndex: number) => void;
  onRemoveEntry: (key: string) => void;
}

export interface EntryListProps extends EntryActions {
  entries: EntryDraft[];
  tasks: Task[];
  canEdit: boolean;
  onAddEntry: (task: Task) => void;
}

export interface EntryRowProps extends EntryActions {
  entry: EntryDraft;
  index: number;
  entryCount: number;
  canEdit: boolean;
}

export interface TaskChoiceDialogProps {
  tasks: Task[];
  onChoose: (task: Task) => void;
  onClose: () => void;
}
