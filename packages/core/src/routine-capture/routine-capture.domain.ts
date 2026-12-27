import type { CapturedItem } from '../name-capture/name-capture.domain';

export type CapturedRoutine = CapturedItem;

export interface RoutineCaptureEffects {
  finishCapture(routine: CapturedRoutine): void;
  refreshRoutines(): void;
}
