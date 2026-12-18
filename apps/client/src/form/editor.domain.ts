import type { EditorPhase } from '@run-my-day/core/editor';
import type { SaveStatus } from '@run-my-day/core/task-editor';

export interface DeleteConfirmationProps {
  title: string;
  actionTitle?: string;
  busyTitle?: string;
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
  archiveLabel: string;
  isArchived: boolean;
  canArchive: boolean;
  onLeave: () => void;
  onClose: () => void;
  onArchive: () => void;
}

export interface EditorConfirmationsProps {
  archiveTitle: string;
  phase: EditorPhase;
  saveStatus: SaveStatus;
  onConfirmArchive: () => void;
  onCancelArchive: () => void;
  onLeave: () => void;
  onCancelLeave: () => void;
}

export interface UndoControls {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export interface SelectAndUndoButtonsProps {
  selectLabel: string;
  canSelect: boolean;
  onSelect: () => void;
  undoControls: UndoControls;
}
