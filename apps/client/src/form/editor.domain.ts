import type { EditorPhase } from '@run-my-day/core/editor';
import type { ComponentType, PropsWithChildren, ReactNode } from 'react';

import type { IconProps } from './form.domain';

export interface DeleteConfirmationProps {
  title: string;
  detail?: string;
  actionTitle?: string;
  busyTitle?: string;
  isOpen: boolean;
  isDeleting: boolean;
  problem?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
  onDismiss?: () => void;
}

export interface EditorMenuItem {
  label: string;
  icon: ComponentType<IconProps>;
  isDisabled?: boolean;
  onPress: () => void;
}

export interface EditorMenuProps {
  items: EditorMenuItem[];
}

export interface EditorHeaderActionsProps {
  phase: EditorPhase;
  backLabel: string;
  undoControls: UndoControls | null;
  menuItems: EditorMenuItem[];
  extraAction?: ReactNode;
  onLeave: () => void;
  onClose: () => void;
}

export interface EditorConfirmationsProps {
  archiveTitle: string;
  archiveDetail?: string;
  phase: EditorPhase;
  onConfirmArchive: () => void;
  onCancelArchive: () => void;
  onLeave: () => void;
  onCancelLeave: () => void;
}

export interface UndoEvent {
  type: 'undoRequested' | 'redoRequested';
}

export interface UndoControls {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export interface EditorTitleFieldProps {
  label: string;
  title: string;
  errorId: string | null;
  canEdit: boolean;
  onChangeTitle: (title: string) => void;
}

export type EditorHeadingProps = PropsWithChildren<{
  label?: string;
  name: string;
  nameError: string | null;
  reasons: (string | null)[];
  canEdit: boolean;
  onChangeName: (name: string) => void;
}>;
