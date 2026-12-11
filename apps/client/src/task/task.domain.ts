import type { Task } from '@run-my-day/core/task';
import type { StepDraft, TaskEditorEvent } from '@run-my-day/core/task-editor';
import type { Dispatch, SetStateAction } from 'react';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

type TaskSummary = Pick<Task, 'id' | 'title' | 'steps'>;

export type TaskListView = 'loading' | 'loadFailed' | 'empty' | 'tasks';

export interface TaskListProps {
  view: TaskListView;
  tasks: TaskSummary[];
  onRetry: () => void;
}

export interface TaskLoadFailureProps {
  onRetry: () => void;
}

export interface TaskItemsProps {
  tasks: TaskSummary[];
}

export interface TaskEditorScreenProps {
  id: string;
  onDone: () => void;
}

export interface TaskEditorFormProps extends StepListProps {
  title: string;
  titleError: string | null;
  errorMessage: string | null;
  isSaving: boolean;
  onChangeTitle: (title: string) => void;
  onSave: () => void;
}

interface StepActions {
  onAddStep: () => void;
  onRenameStep: (key: string, title: string) => void;
  onMoveStep: (key: string, toIndex: number) => void;
  onDeleteStep: (key: string) => void;
}

export interface StepListProps extends StepActions {
  steps: StepDraft[];
  stepsError: string | null;
  canEdit: boolean;
}

export interface StepRowProps extends Omit<StepActions, 'onAddStep'> {
  step: StepDraft;
  index: number;
  stepCount: number;
  canEdit: boolean;
}

export interface DeleteTaskConfirmationProps {
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface AddTaskFormProps {
  title: string;
  titleError: string | null;
  saveError: string | null;
  canAddTask: boolean;
  isSaving: boolean;
  saveUnconfirmed: boolean;
  onChangeTitle: (title: string) => void;
  onSubmitTask: () => void;
  onRefreshTasks: () => void;
}

export interface StepChanger {
  actor: { getSnapshot: () => { value: string } };
  send: (event: TaskEditorEvent) => void;
  setSteps: Dispatch<SetStateAction<StepDraft[]>>;
  setIsLastStepKept: Dispatch<SetStateAction<boolean>>;
}
