import type { EditorPhase } from '@run-my-day/core/editor';
import type { SaveStatus } from '@run-my-day/core/task-editor';

export interface DeleteConfirmationProps {
  title: string;
  isOpen: boolean;
  isDeleting: boolean;
  problem?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  onDismiss?: () => void;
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
