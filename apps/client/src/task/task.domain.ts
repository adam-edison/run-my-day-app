import type { ChosenTaskStatus, Task, TaskPriority, TaskStatus } from '@run-my-day/core/task';
import type { StepDraft } from '@run-my-day/core/task-editor';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

type TaskSummary = Pick<Task, 'id' | 'title' | 'status' | 'priority' | 'steps'>;

export type TaskListView = 'loading' | 'loadFailed' | 'empty' | 'allHidden' | 'tasks';

export interface TaskListProps {
  view: TaskListView;
  tasks: TaskSummary[];
  onRetry: () => void;
}

export interface DoneAndCanceledSwitchProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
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

export interface TaskEditorFormProps extends StepListProps, StatusChoiceProps, PriorityChoiceProps {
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
  onChangeStepLoopCount: (key: string, loopCount: number) => void;
  onMoveStep: (key: string, toIndex: number) => void;
  onDeleteStep: (key: string) => void;
  onPasteSteps: (afterKey: string, copiedSteps: StepDraft[]) => void;
  onMarkStepDone: (key: string, timeSpentSeconds: number | null) => void;
}

export interface StepListProps extends StepActions {
  onSave: () => void;
  steps: StepDraft[];
  stepsError: string | null;
  canEdit: boolean;
}

export interface StepRowProps extends Omit<
  StepActions,
  'onAddStep' | 'onChangeStepEstimate' | 'onChangeStepLoopCount' | 'onPasteSteps' | 'onMarkStepDone'
> {
  onSave: () => void;
  onOpenEstimate: (key: string) => void;
  onOpenLoopCount: (key: string) => void;
  onOpenTimeSpent: (key: string) => void;
  onToggleSelected: (key: string) => void;
  onPasteAfter: ((key: string) => void) | null;
  isSelected: boolean;
  step: StepDraft;
  index: number;
  stepCount: number;
  canEdit: boolean;
}

export interface LeaveTaskConfirmationProps {
  isOpen: boolean;
  canSave: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

export interface StepEstimateDialogProps {
  onChoose: (estimateSeconds: number) => void;
  onClose: () => void;
}

interface DigitEntry {
  display: string;
  hasDigits: boolean;
  error: string | null;
  typeDigit: (digit: string) => void;
  deleteDigit: () => void;
  choose: () => void;
}

export interface DigitEntryDialogProps {
  title: string;
  label: string;
  placeholder?: string;
  entry: DigitEntry;
  onClose: () => void;
}

export interface StepLengthButtonProps {
  name: string;
  estimateSeconds: number;
  canEdit: boolean;
  height: number;
  onPress: () => void;
}

export interface StepLoopButtonProps {
  name: string;
  loopCount: number;
  canEdit: boolean;
  onPress: () => void;
}

export interface StepLoopCountDialogProps {
  onChoose: (loopCount: number) => void;
  onClose: () => void;
}

export interface StepDoneCheckboxProps {
  name: string;
  isDone: boolean;
  canMarkDone: boolean;
  height: number;
  onPress: () => void;
}

export interface StepTimeSpentDialogProps {
  stepTitle: string;
  estimateSeconds: number;
  onChoose: (timeSpentSeconds: number | null) => void;
  onClose: () => void;
}

export interface DurationKeypadProps {
  label: string;
  display: string;
  placeholder?: string;
  deleteLabel?: string;
  hasDigits: boolean;
  onTypeDigit: (digit: string) => void;
  onDeleteDigit: () => void;
  onChoose: () => void;
}

export interface StatusChoiceProps {
  status: TaskStatus;
  canEdit: boolean;
  onChangeStatus: (status: ChosenTaskStatus) => void;
}

export interface PriorityChoiceProps {
  priority: TaskPriority;
  canEdit: boolean;
  onChangePriority: (priority: TaskPriority) => void;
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
