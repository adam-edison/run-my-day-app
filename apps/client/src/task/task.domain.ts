import type { ChosenTaskStatus, NewTaskDraft, TaskStatus } from '@run-my-day/core/task';
import type { StepDraft, StepMode, StepPastePosition } from '@run-my-day/core/task-editor';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import type { NewTaskValueField } from '@run-my-day/core/task-view-picker';
import type { PropsWithChildren, ReactNode } from 'react';

import type { UndoControls } from '../form/editor.domain';
import { rowMinHeight, spacing } from '../theme/theme.domain';
import type { TaskViewListProps } from '../task-view/task-view.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { DueFieldsProps } from './due.domain';
import type { TaskNotesProps } from './notes.domain';
import type { PriorityMenuProps } from './priority.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type TaskSummary = Pick<
  TaskListItem,
  | 'id'
  | 'title'
  | 'status'
  | 'priority'
  | 'steps'
  | 'dueStatus'
  | 'dueText'
  | 'repeatText'
  | 'lastDoneText'
>;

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

export interface TaskItemProps {
  task: TaskSummary;
  indent: number;
}

export interface TaskRowProps {
  task: TaskSummary;
  caption: string;
  leading?: ReactNode;
  isLinkDisabled?: boolean;
}

export interface TaskEditorScreenProps {
  id: string;
  onDone: () => void;
}

export interface DueLineProps {
  dueText: string;
  isOverdue: boolean;
  repeatText: string | null;
  lastDoneText: string | null;
}

export interface RepeatLabelProps {
  repeatText: string;
}

export interface TaskEditorFormProps
  extends
    StepListProps,
    Omit<StatusMenuProps, 'canEdit'>,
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

interface StepActions {
  copiedStepCount: number;
  addStep: () => void;
  insertStep: (index: number) => void;
  renameStep: (key: string, title: string) => void;
  changeStepEstimate: (key: string, estimateSeconds: number) => void;
  changeStepLoopCount: (key: string, loopCount: number) => void;
  changeStepWaitForDone: (key: string, waitForDone: boolean) => void;
  moveStep: (key: string, toIndex: number) => void;
  startDrag: () => void;
  endDrag: (key: string, toIndex: number) => void;
  startSelecting: () => void;
  stopSelecting: () => void;
  startInserting: () => void;
  stopInserting: () => void;
  toggleStep: (key: string) => void;
  selectAll: () => void;
  selectNone: () => void;
  copySteps: () => void;
  pasteSteps: (position: StepPastePosition) => void;
  deleteSelectedSteps: () => void;
  markStepDone: (key: string, timeSpentSeconds: number | null) => void;
}

export interface CopiedStepsInterface {
  getSteps(): StepDraft[];
  subscribe(listener: () => void): () => void;
  copy(steps: StepDraft[]): void;
}

export interface StepSelectionBarProps {
  undoControls: UndoControls;
  selectedSteps: StepDraft[];
  stepCount: number;
  copiedStepCount: number;
  canEdit: boolean;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onPaste: (position: StepPastePosition) => void;
  onDone: () => void;
}

export interface PasteMenuProps {
  isOpen: boolean;
  firstStep: StepDraft | undefined;
  lastStep: StepDraft | undefined;
  onPaste: (position: StepPastePosition) => void;
  onClose: () => void;
}

export interface TaskEditorBarProps {
  undoControls: UndoControls;
  canEdit: boolean;
  onAddStep: () => void;
  onInsert: () => void;
  onSelect: () => void;
}

export interface StepListProps {
  steps: StepDraft[];
  stepsError: string | null;
  canEdit: boolean;
  stepMode: StepMode | null;
  canMarkStepDone: boolean;
  selectedKeys: string[];
  stepActions: StepActions;
  undoControls: UndoControls;
  toast: ReactNode;
}

export interface StepRowProps {
  onRenameStep: (key: string, title: string) => void;
  onMoveStep: (key: string, toIndex: number) => void;
  onOpenEstimate: (key: string) => void;
  onOpenLoopCount: (key: string) => void;
  onOpenSettings: (key: string) => void;
  onOpenTimeSpent: (key: string) => void;
  onToggleSelected: ((key: string) => void) | null;
  isSelected: boolean;
  step: StepDraft;
  index: number;
  stepCount: number;
  canEdit: boolean;
  canMarkDone: boolean;
  isSortable?: boolean;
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

export interface StepInsertBarProps {
  onCancel: () => void;
}

export interface TaskCaptureDialogProps {
  onClose: () => void;
  onCaptured: () => void;
}

export const TASK_VIEW_PANEL_WIDTH = 260;

export const TASK_ITEM_HEIGHT = rowMinHeight + spacing.sm;

export function toTaskListIndent(isPhone: boolean): number {
  return isPhone ? 0 : TASK_VIEW_PANEL_WIDTH + spacing.xxl;
}
