import type { NewTaskValues } from '@run-my-day/core/task-view-picker';

export type CaptureKind = 'task' | 'routine';

export interface CapturedItem {
  id: string;
  isEditorWanted: boolean;
}

export interface CaptureDialogProps {
  isOpen: boolean;
  kind: CaptureKind;
  viewValues: NewTaskValues | null;
  onChooseKind: (kind: CaptureKind) => void;
  onClose: () => void;
  onCaptured: (kind: CaptureKind, item: CapturedItem) => void;
  onUnconfirmed: () => void;
}

export interface CaptureKindTabsProps {
  kind: CaptureKind;
  canChoose: boolean;
  onChoose: (kind: CaptureKind) => void;
}
