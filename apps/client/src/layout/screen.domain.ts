import type { SaveStatus } from '@run-my-day/core/task-editor';
import type { PropsWithChildren, ReactNode } from 'react';

export interface ScreenHeaderActions {
  start: ReactNode;
  end: ReactNode;
}

export interface ScreenToast {
  edge: 'top' | 'bottom';
  contents: ReactNode;
}

export type ToastProps = PropsWithChildren<{ message: string | null }>;

export interface ClosableToastProps extends ToastProps {
  onClose: () => void;
}

export interface Notice {
  message: string | null;
  show: (message: string) => void;
  close: () => void;
}

export interface ScreenSaveStatus {
  status: SaveStatus;
  savedText: string | null;
  onShowReason: (() => void) | null;
}

export interface ScreenTitleNote {
  text: string;
  place: 'above' | 'below' | 'beside';
}

export interface ScreenSlots {
  setTools: (tools: ReactNode) => void;
  setToast: (toast: ScreenToast | null) => void;
  setHeaderActions: (actions: ScreenHeaderActions | null) => void;
  setTitle: (title: string | null) => void;
  setTitleNote: (note: ScreenTitleNote | null) => void;
  setSaveStatus: (status: ScreenSaveStatus | null) => void;
}
