import type { DayOfTheWeek } from '@run-my-day/core/day-and-time';
import type {
  ChosenTaskStatus,
  DueDraft,
  RepeatDraft,
  TaskPriority,
  TaskStatus,
} from '@run-my-day/core/task';
import type { StepDraft } from '@run-my-day/core/task-editor';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import type { NoteBlock, NoteSpan } from '@run-my-day/core/task-notes';
import type { ReactNode } from 'react';
import type { TextProps } from 'react-native';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

type TaskSummary = Pick<
  TaskListItem,
  'id' | 'title' | 'status' | 'priority' | 'steps' | 'dueStatus' | 'dueText' | 'repeatText'
>;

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

export interface RepeatFieldsProps {
  repeat: RepeatDraft;
  repeatError: string | null;
  repeatEndsError: string | null;
  canEdit: boolean;
  onChangeRepeat: (repeat: RepeatDraft) => void;
  onSave: () => void;
}

export type RepeatEndsProps = Omit<RepeatFieldsProps, 'repeatError'>;

export type RepeatPartProps = Omit<RepeatFieldsProps, 'repeatEndsError'>;

export interface RepeatDaysProps {
  days: DayOfTheWeek[];
  canEdit: boolean;
  onChangeDays: (days: DayOfTheWeek[]) => void;
}

export interface TaskEditorFormProps
  extends
    StepListProps,
    StatusChoiceProps,
    PriorityChoiceProps,
    Omit<DueFieldsProps, 'canEdit' | 'onSave'>,
    Omit<RepeatFieldsProps, 'canEdit' | 'onSave'> {
  title: string;
  notes: string;
  notesError: string | null;
  onChangeNotes: (notes: string) => void;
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
  'onAddStep' | 'onChangeStepEstimate' | 'onPasteSteps' | 'onMarkStepDone'
> {
  onSave: () => void;
  onOpenEstimate: (key: string) => void;
  onOpenTimeSpent: (key: string) => void;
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

export interface StepRowLeadProps extends Pick<
  StepRowProps,
  'step' | 'canEdit' | 'isSelected' | 'onToggleSelected' | 'onOpenTimeSpent'
> {
  name: string;
  height: number;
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

export interface FormattedNotesProps {
  notes: string;
}

export interface NoteBlocksProps {
  blocks: NoteBlock[];
}

export interface NoteBlockViewProps {
  block: NoteBlock;
}

export interface NoteSectionProps {
  summary: string;
  children: ReactNode;
}

export interface NoteTextProps extends TextProps {
  spans: NoteSpan[];
}
