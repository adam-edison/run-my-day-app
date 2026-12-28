import type { TabLockInterface, TabLockListener } from '../tab-lock.domain';

export class TabLockClient implements TabLockInterface {
  start(listener: TabLockListener): () => void {
    listener('held');
    return () => undefined;
  }

  takeOver(): void {
    return;
  }
}
