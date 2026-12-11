import type { DueDraft } from '@run-my-day/core/task';
import type { StepDraft } from '@run-my-day/core/task-editor';
import type { TaskListItem } from '@run-my-day/core/task-screen';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

type TaskSummary = Pick<TaskListItem, 'id' | 'title' | 'steps' | 'dueStatus' | 'dueText'>;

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

export interface DueLabelProps {
  task: TaskSummary;
}

export interface DueFieldsProps {
  due: DueDraft;
  dueDateError: string | null;
  dueTimeError: string | null;
  canEdit: boolean;
  onChangeDue: (due: DueDraft) => void;
  onSave: () => void;
}

export interface TaskEditorFormProps
  extends StepListProps, Omit<DueFieldsProps, 'canEdit' | 'onSave'> {
  title: string;
  hasChanges: boolean;
  titleError: string | null;
  errorMessage: string | null;
  isSaving: boolean;
  onChangeTitle: (title: string) => void;
  onSave: () => void;
}

interface StepActions {
  onAddStep: () => void;
  onRenameStep: (key: string, title: string) => void;
  onChangeStepEstimate: (key: string, estimateSeconds: number) => void;
  onMoveStep: (key: string, toIndex: number) => void;
  onDeleteStep: (key: string) => void;
  onPasteSteps: (afterKey: string, copiedSteps: StepDraft[]) => void;
}

export interface StepListProps extends StepActions {
  onSave: () => void;
  steps: StepDraft[];
  stepsError: string | null;
  canEdit: boolean;
}

export interface StepRowProps extends Omit<
  StepActions,
  'onAddStep' | 'onChangeStepEstimate' | 'onPasteSteps'
> {
  onSave: () => void;
  onOpenEstimate: (key: string) => void;
  onToggleSelected: ((key: string) => void) | null;
  onPasteAfter: ((key: string) => void) | null;
  isSelected: boolean;
  step: StepDraft;
  index: number;
  stepCount: number;
  canEdit: boolean;
}

export interface DeleteTaskConfirmationProps {
  isOpen: boolean;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface LeaveTaskConfirmationProps {
  isOpen: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

export interface StepEstimateDialogProps {
  onChoose: (estimateSeconds: number) => void;
  onClose: () => void;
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
