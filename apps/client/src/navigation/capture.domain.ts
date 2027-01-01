import type { PageArea } from '@run-my-day/core/area-pages';
import type { CapturedItem } from '@run-my-day/core/name-capture';
import type { NewTaskValues } from '@run-my-day/core/task-view-picker';

import type { StepAdder, StepKind } from '../task/step-adder.domain';

export type SavedKind = 'task' | 'routine' | 'block';

export interface AddedItem {
  kind: SavedKind;
  id: string;
}

export interface AwaitedItem {
  item: AddedItem;
  from: string;
}

export interface CaptureInput {
  isShown: boolean;
  isPhone: boolean;
  isExpired: boolean;
  shownArea: PageArea;
}

export type CaptureKind = StepKind | SavedKind;

export interface CaptureDialogProps {
  isOpen: boolean;
  chosenKind: CaptureKind | null;
  viewValues: NewTaskValues | null;
  stepAdder: StepAdder | null;
  onChooseKind: (kind: CaptureKind) => void;
  onClose: () => void;
  onCaptured: (kind: SavedKind, item: CapturedItem) => void;
  onStepAdded: () => void;
  onUnconfirmed: () => void;
}

export interface CaptureKindTabsProps {
  kinds: CaptureKind[];
  kind: CaptureKind;
  canChoose: boolean;
  onChoose: (kind: CaptureKind) => void;
}
