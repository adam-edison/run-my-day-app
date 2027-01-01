import type { StepMusic } from '@run-my-day/core/run-music';
import type { ChosenTaskStatus, NewTaskDraft, TaskStatus } from '@run-my-day/core/task';
import type { CapturedTask } from '@run-my-day/core/task-capture';
import type {
  SaveStatus,
  StepDraft,
  StepGroupDraft,
  TaskEditorActor,
  TaskEditorState,
} from '@run-my-day/core/task-editor';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import type { LimitParts, LimitUse, TaskViewLimit, TooLongStep } from '@run-my-day/core/task-view';
import type { NewTaskValueField, NewTaskValues } from '@run-my-day/core/task-view-picker';
import type { PropsWithChildren, ReactNode } from 'react';

import type { AddedName } from '../form/quick-add.domain';
import type { TaskLabelValues } from '../label/label.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { TaskCommentControls } from '../task-comment/task-comment.domain';
import type { TaskMoveHandler } from '../task-view/task-view.domain';
import type { OpenStepsChoice } from './completion.domain';
import type { DueFieldsProps } from './due.domain';
import type { NotesRowProps } from './notes.domain';
import type { PriorityMenuProps } from './priority.domain';
import type { StepListProps } from './step.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface KeptNewTaskDraft {
  draft: NewTaskDraft;
  chosenFields: NewTaskValueField[];
}

export interface TasksScreenProps {
  openedViewId: string | null;
}

export type TaskListView = 'loading' | 'loadFailed' | 'empty' | 'allHidden' | 'noMatch' | 'tasks';

export type TaskEditorProviderProps = PropsWithChildren<{ id: string; onDone: () => void }>;

export interface TaskLeaveInput {
  actor: TaskEditorActor;
  comments: TaskCommentControls;
  isLeaveBlocked: boolean;
  isDone: boolean;
  onDone: () => void;
}

export interface TaskEditorScreenProps {
  onDone: () => void;
  onOpenItem: (key: string) => void;
  onOpenNotes: () => void;
  onOpenSettings: () => void;
}

export interface TaskSettingsScreenProps {
  onBack: () => void;
}

export interface TaskLoadMessageProps {
  state: TaskEditorState;
  onRetry: () => void;
}

export interface StepMusicChoiceScreenProps {
  itemKey: string;
  onBack: () => void;
}

export interface StepEditorScreenProps extends StepMusicChoiceScreenProps {
  onOpenMusic: () => void;
}

export interface StepMusicRowProps {
  music: StepMusic | undefined;
  canEdit: boolean;
  onPress: () => void;
}

export type StepStatusAccess = 'locked' | 'waiting' | 'open';

export interface StepStatusRowProps {
  step: StepDraft;
  stepActions: StepListProps['stepActions'];
  access: StepStatusAccess;
}

export interface StepEditorProps {
  taskId: string;
  step: StepDraft | undefined;
  group: StepGroupDraft | undefined;
  stepActions: StepListProps['stepActions'];
  nameError: string | null;
  isTaskOpen: boolean;
  statusAccess: StepStatusAccess;
  saveStatus: SaveStatus;
  onBack: () => void;
  onOpenMusic: () => void;
}

interface ItemSettingsProps {
  stepActions: StepListProps['stepActions'];
  nameError: string | null;
  canEdit: boolean;
}

export interface StepSettingsProps extends ItemSettingsProps {
  taskId: string;
  step: StepDraft;
  statusAccess: StepStatusAccess;
  saveStatus: SaveStatus;
  onOpenMusic: () => void;
}

export interface StepGroupSettingsProps extends ItemSettingsProps {
  group: StepGroupDraft;
  onUngroup: () => void;
}

export interface TaskNotesScreenProps {
  onBack: () => void;
}

export interface TaskEditorFormProps
  extends
    Omit<StepListProps, 'saveError'>,
    Omit<StatusMenuProps, 'canEdit' | 'isRepeating'>,
    PriorityMenuProps,
    TaskLabelValues,
    Omit<NotesRowProps, 'onPress'>,
    Omit<DueFieldsProps, 'canEdit'> {
  canChangeStatus: boolean;
  title: string;
  titleError: string | null;
  errorMessage: string | null;
  startAction: ReactNode;
  onChangeTitle: (title: string) => void;
  onChangeLabels: (labels: Partial<TaskLabelValues>) => void;
  onOpenNotes: () => void;
}

export interface TaskStatusIconProps {
  status: TaskStatus;
  size?: number;
  shareDone?: number;
}

export interface ProgressCircleProps {
  size: number;
  shareDone: number;
  color: string;
}

export interface StatusMenuProps {
  status: TaskStatus;
  isRepeating: boolean;
  canEdit: boolean;
  canComplete: boolean;
  isSlidingIn: boolean;
  onChangeStatus: (status: ChosenTaskStatus) => void;
  onCompleteTask: (openSteps: OpenStepsChoice) => void;
}

export interface CancelRepeatingTaskConfirmationProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface CompleteTaskConfirmationProps {
  isOpen: boolean;
  onChoose: (openSteps: OpenStepsChoice) => void;
  onCancel: () => void;
}

export interface TaskCaptureInput {
  isOpen: boolean;
  added: AddedName;
  viewValues: NewTaskValues | null;
  onCaptured: (task: CapturedTask) => void;
  onUnconfirmed: () => void;
}

export interface TaskListMessageProps {
  view: Exclude<TaskListView, 'tasks'>;
  onRetry: () => void;
}

export interface TooLongHeaderProps {
  fittingLimit: TaskViewLimit;
  onRaiseLimit: (limit: TaskViewLimit) => void;
}

export interface TooLongRowProps {
  step: TooLongStep;
}

export interface LimitHeaderProps {
  title: string;
  text: string | null;
}

export type TaskListEntry =
  | { type: 'task'; task: TaskListItem; isStriped: boolean }
  | { type: 'tooLongStep'; step: TooLongStep }
  | { type: 'tooLong' }
  | { type: 'within' }
  | { type: 'afterLimit' }
  | { type: 'notDue' };

export interface TaskListProps {
  parts: LimitParts<TaskListItem>;
  limitUse: LimitUse | null;
  fittingLimit: TaskViewLimit | null;
  onRaiseLimit: (limit: TaskViewLimit) => void;
  moveTask: TaskMoveHandler | null;
  onEndReached: () => void;
  onHoldTask: (task: TaskListItem) => void;
}

export interface TaskRowSideProps extends Pick<TaskListItem, 'dueText' | 'dueStatus' | 'status'> {
  timeText: string | null;
}

export interface TaskListRowProps {
  task: TaskListItem;
  timeText: string | null;
  isStriped: boolean;
  onMove: ((offset: number) => void) | null;
  onHold: () => void;
}
