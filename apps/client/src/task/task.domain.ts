import type { ChosenTaskStatus, DueDraft, TaskStatus } from '@run-my-day/core/task';
import type {
  StepDraft,
  StepMode,
  StepPastePosition,
  TaskEditorState,
} from '@run-my-day/core/task-editor';
import type { TaskListItem } from '@run-my-day/core/task-screen';
import type { RefObject } from 'react';

import type { ViewElement } from '../layout/layout.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';
import type { DuePickerKind, RepeatFieldsProps } from './repeat.domain';

export interface TaskApiClientInput {
  serverConnection: ServerConnectionInterface;
}

type TaskSummary = Pick<
  TaskListItem,
  'id' | 'title' | 'status' | 'steps' | 'dueStatus' | 'dueText' | 'repeatText'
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

export interface DueFieldsProps extends Omit<RepeatFieldsProps, 'dueDate'> {
  due: DueDraft;
  dueDateError: string | null;
  dueTimeError: string | null;
  canSkipOccurrence: boolean;
  onChangeDue: (due: DueDraft) => void;
  onSkipOccurrence: () => void;
}

export interface DueSheetProps extends DueFieldsProps {
  openPicker: DuePickerKind | null;
  anchorRef: RefObject<ViewElement | null>;
  onClose: () => void;
}

export interface TaskEditorFormProps
  extends StepListProps, StatusMenuProps, Omit<DueFieldsProps, 'canEdit' | 'canSkipOccurrence'> {
  title: string;
  titleError: string | null;
  saveStatusText: string;
  errorMessage: string | null;
  onChangeTitle: (title: string) => void;
}

interface StepActions {
  copiedStepCount: number;
  addStep: () => void;
  renameStep: (key: string, title: string) => void;
  changeStepEstimate: (key: string, estimateSeconds: number) => void;
  moveStep: (key: string, toIndex: number) => void;
  startDrag: () => void;
  endDrag: (key: string, toIndex: number) => void;
  startSelecting: () => void;
  stopSelecting: () => void;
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

export interface UndoControls {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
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

export interface TaskEditorHeaderActionsProps {
  phase: TaskEditorState['phase'];
  onLeave: () => void;
  onClose: () => void;
  onDelete: () => void;
}

export interface TaskEditorBarProps {
  undoControls: UndoControls;
  canEdit: boolean;
  onAddStep: () => void;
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
}

export interface StepRowProps {
  onRenameStep: (key: string, title: string) => void;
  onMoveStep: (key: string, toIndex: number) => void;
  onOpenEstimate: (key: string) => void;
  onOpenTimeSpent: (key: string) => void;
  onToggleSelected: ((key: string) => void) | null;
  isSelected: boolean;
  step: StepDraft;
  index: number;
  stepCount: number;
  canEdit: boolean;
  canMarkDone: boolean;
}

export interface TaskStatusIconProps {
  status: TaskStatus;
  size?: number;
}

export interface StatusMenuProps {
  status: TaskStatus;
  canEdit: boolean;
  canComplete: boolean;
  onChangeStatus: (status: ChosenTaskStatus) => void;
  onCompleteTask: () => void;
}

export interface CompleteTaskConfirmationProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface DeleteTaskConfirmationProps {
  isOpen: boolean;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface LeaveTaskConfirmationProps {
  isOpen: boolean;
  reason: string;
  onLeave: () => void;
  onCancel: () => void;
}

interface UnconfirmedSave {
  message: string;
  actionTitle: string;
  onAction: () => void;
}

export interface AddTaskFormProps {
  title: string;
  titleError: string | null;
  saveError: string | null;
  canAddTask: boolean;
  isSaving: boolean;
  unconfirmedSave: UnconfirmedSave | null;
  autoFocus?: boolean;
  onChangeTitle: (title: string) => void;
  onSubmitTask: () => void;
}

export interface TaskCaptureDialogProps {
  onClose: () => void;
}
