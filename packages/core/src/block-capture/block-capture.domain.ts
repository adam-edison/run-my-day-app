import type { CapturedItem } from '../name-capture/name-capture.domain';

type CapturedBlock = CapturedItem;

export interface BlockCaptureEffects {
  finishCapture(block: CapturedBlock): void;
  refreshBlocks(): void;
}
