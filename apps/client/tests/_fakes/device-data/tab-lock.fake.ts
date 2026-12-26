import type {
  TabLockInterface,
  TabLockListener,
} from '../../../src/device-data/device-data.domain';

export class TabLockFake implements TabLockInterface {
  private listener: TabLockListener | null = null;

  start(listener: TabLockListener): () => void {
    this.listener = listener;
    listener('heldElsewhere');
    return () => {
      this.listener = null;
    };
  }

  takeOver(): void {
    this.listener?.('held');
  }
}
