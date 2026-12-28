export type TabLockState = 'checking' | 'held' | 'heldElsewhere';

export type TabLockListener = (state: TabLockState) => void;

export interface TabLockInterface {
  start(listener: TabLockListener): () => void;
  takeOver(): void;
}
