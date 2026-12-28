import type { NewTaskValues } from '@run-my-day/core/task-view-picker';

import type { StepAdder, StepKind } from '../task/step-adder.domain';

type SavedKind = 'task' | 'routine' | 'block';

export type CaptureKind = StepKind | SavedKind;

export interface CapturedItem {
  id: string;
  isEditorWanted: boolean;
}

export interface CaptureDialogProps {
  isOpen: boolean;
  chosenKind: CaptureKind | null;
  viewValues: NewTaskValues | null;
  stepAdder: StepAdder | null;
  onChooseKind: (kind: CaptureKind) => void;
  onClose: () => void;
  onCaptured: (kind: SavedKind, item: CapturedItem) => void;
  onUnconfirmed: () => void;
}

export interface CaptureKindTabsProps {
  kinds: CaptureKind[];
  kind: CaptureKind;
  canChoose: boolean;
  onChoose: (kind: CaptureKind) => void;
}
