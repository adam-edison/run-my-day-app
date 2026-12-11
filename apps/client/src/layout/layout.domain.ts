import type { Href } from 'expo-router';

export interface DeleteConfirmationProps {
  title: string;
  isOpen: boolean;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface LeaveConfirmationProps {
  isOpen: boolean;
  canSave: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

export interface LinkRowProps {
  href: Href;
  title: string;
}

export interface RefreshEvent {
  type: 'refreshed';
}
