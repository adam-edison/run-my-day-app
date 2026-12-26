import type { ChangeSignal } from '@run-my-day/core/contract';
import type { ChangeStreamInterface, WatchEnd } from '@run-my-day/core/sync';

export class ChangeStreamFake implements ChangeStreamInterface {
  private readonly watchers = new Set<(signal: ChangeSignal) => void>();

  async watch(onSignal: (signal: ChangeSignal) => void, signal: AbortSignal): Promise<WatchEnd> {
    this.watchers.add(onSignal);
    onSignal({ type: 'alive' });
    await new Promise<void>(resolve => signal.addEventListener('abort', () => resolve()));
    this.watchers.delete(onSignal);
    return 'ended';
  }

  sendSignal(signal: ChangeSignal): void {
    this.watchers.forEach(onSignal => onSignal(signal));
  }
}
