import type {
  CapturedItem,
  createNameCaptureMachine,
  NameCaptureEffects,
  NameCaptureRejection,
} from '@run-my-day/core/name-capture';

export interface NameCaptureInput {
  keptName: string | null;
  keptNameKey: string;
  unconfirmedMessage: string;
  createMachine: (effects: NameCaptureEffects) => ReturnType<typeof createNameCaptureMachine>;
  toSaveError: (rejection: NameCaptureRejection | null) => string | null;
  onCaptured: (item: CapturedItem) => void;
  onUnconfirmed: () => void;
}
