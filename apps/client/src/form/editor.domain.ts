import type { RoutineEditorState } from '@run-my-day/core/routine-editor';
import type { SaveStatus, TaskEditorState } from '@run-my-day/core/task-editor';

type EditorPhase = TaskEditorState['phase'] | RoutineEditorState['phase'];

export interface DeleteConfirmationProps {
  title: string;
  isOpen: boolean;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface EditorHeaderActionsProps {
  phase: EditorPhase;
  backLabel: string;
  deleteLabel: string;
  onLeave: () => void;
  onClose: () => void;
  onDelete: () => void;
}

export interface EditorConfirmationsProps {
  deleteTitle: string;
  phase: EditorPhase;
  saveStatus: SaveStatus;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onLeave: () => void;
  onCancelLeave: () => void;
}
