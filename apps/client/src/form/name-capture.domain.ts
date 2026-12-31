import type {
  CapturedItem,
  createNameCaptureMachine,
  NameCaptureEffects,
  NameCaptureRejection,
} from '@run-my-day/core/name-capture';

import type { AddedName } from './quick-add.domain';

export interface NameCaptureInput {
  added: AddedName;
  keptName: string | null;
  keptNameKey: string;
  unconfirmedMessage: string;
  createMachine: (effects: NameCaptureEffects) => ReturnType<typeof createNameCaptureMachine>;
  toSaveError: (rejection: NameCaptureRejection | null) => string | null;
  onCaptured: (item: CapturedItem) => void;
  onUnconfirmed: () => void;
}
