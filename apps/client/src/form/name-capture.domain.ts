import type {
  CapturedItem,
  createNameCaptureMachine,
  NameCaptureEffects,
  NameCaptureRejection,
} from '@run-my-day/core/name-capture';

import type { AddedName } from './quick-add.domain';

export interface NameCaptureCallbacks {
  added: AddedName;
  onCaptured: (item: CapturedItem) => void;
  onUnconfirmed: () => void;
}

export interface NameAddFormProps {
  isShown: boolean;
  name: string;
  nameError: string | null;
  saveError: string | null;
  isSaving: boolean;
  addedName: string | null;
  onChangeName: (name: string) => void;
  onClose: () => void;
  onAdd: () => void;
  onAddAndOpen: () => void;
}

export interface NameCaptureInput extends NameCaptureCallbacks {
  keptName: string | null;
  keptNameKey: string;
  unconfirmedMessage: string;
  createMachine: (effects: NameCaptureEffects) => ReturnType<typeof createNameCaptureMachine>;
  toSaveError: (rejection: NameCaptureRejection | null) => string | null;
}
