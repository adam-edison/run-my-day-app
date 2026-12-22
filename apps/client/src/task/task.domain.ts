import type { ChosenTaskStatus, NewTaskDraft, TaskStatus } from '@run-my-day/core/task';
import type { NewTaskValueField } from '@run-my-day/core/task-view-picker';
import type { PropsWithChildren } from 'react';

import { spacing } from '../theme/theme.domain';
import type { TaskViewListProps } from '../task-view/task-view.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { DueFieldsProps } from './due.domain';
import type { TaskNotesProps } from './notes.domain';
import type { PriorityMenuProps } from './priority.domain';
import type { StepListProps } from './step.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export interface KeptNewTaskDraft {
  draft: NewTaskDraft;
  chosenFields: NewTaskValueField[];
}

export type TaskListView = 'loading' | 'loadFailed' | 'empty' | 'allHidden' | 'noMatch' | 'tasks';

export interface TaskListProps {
  view: TaskListView;
  onRetry: () => void;
}

export interface DoneAndCanceledSwitchProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

export interface TaskLoadFailureProps {
  onRetry: () => void;
}

export type TasksHeaderProps = PropsWithChildren<{
  isPhone: boolean;
  viewListProps: TaskViewListProps;
}>;

export interface TaskListFooterProps {
  view: TaskListView;
  indent: number;
  onRetry: () => void;
}

export interface TaskEditorScreenProps {
  id: string;
  onDone: () => void;
}

export interface TaskEditorFormProps
  extends
    StepListProps,
    Omit<StatusMenuProps, 'canEdit' | 'isRepeating'>,
    PriorityMenuProps,
    Omit<TaskNotesProps, 'canEdit' | 'isReadOnly'>,
    Omit<DueFieldsProps, 'canEdit'> {
  canChangeStatus: boolean;
  isReadOnly: boolean;
  title: string;
  titleError: string | null;
  saveStatusText: string;
  errorMessage: string | null;
  onChangeTitle: (title: string) => void;
}

export interface TaskTitleFieldProps {
  title: string;
  errorMessage: string | null;
  canEdit: boolean;
  onChangeTitle: (title: string) => void;
}

export interface TaskStatusIconProps {
  status: TaskStatus;
  size?: number;
}

export interface StatusMenuProps {
  status: TaskStatus;
  isRepeating: boolean;
  canEdit: boolean;
  canComplete: boolean;
  isSlidingIn: boolean;
  onChangeStatus: (status: ChosenTaskStatus) => void;
  onCompleteTask: () => void;
}

export interface CancelRepeatingTaskConfirmationProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface CompleteTaskConfirmationProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface TaskCaptureDialogProps {
  onClose: () => void;
  onCaptured: () => void;
}

export const TASK_VIEW_PANEL_WIDTH = 260;

export function toTaskListIndent(isPhone: boolean): number {
  return isPhone ? 0 : TASK_VIEW_PANEL_WIDTH + spacing.xxl;
}
