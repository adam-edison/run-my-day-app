import type {
  CapturedItem,
  createNameCaptureMachine,
  NameCaptureEffects,
  NameCaptureRejection,
} from '@run-my-day/core/name-capture';

export interface NameCaptureCallbacks {
  onCaptured: (item: CapturedItem) => void;
  onUnconfirmed: () => void;
}

export interface NameAddFormProps {
  isShown: boolean;
  name: string;
  nameError: string | null;
  saveError: string | null;
  isSaving: boolean;
  onChangeName: (name: string) => void;
  onClear: () => void;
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
