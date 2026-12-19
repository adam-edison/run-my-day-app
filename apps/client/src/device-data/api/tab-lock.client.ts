import type { TabLockInterface, TabLockListener } from '../device-data.domain';

export class TabLockClient implements TabLockInterface {
  start(listener: TabLockListener): () => void {
    listener('held');
    return () => undefined;
  }

  takeOver(): void {
    return;
  }
}
