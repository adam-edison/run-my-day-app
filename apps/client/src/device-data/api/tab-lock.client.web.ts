import type { TabLockInterface, TabLockListener, TabLockState } from '../device-data.domain';

const LOCK_NAME = 'run-my-day-device-data';
const TAKE_OVER_MESSAGE = 'takeOver';

export class TabLockClient implements TabLockInterface {
  private listener: TabLockListener | null = null;
  private channel: BroadcastChannel | null = null;
  private state: TabLockState = 'checking';
  private isHeld = false;
  private isWaiting = false;

  start(listener: TabLockListener): () => void {
    this.listener = listener;
    listener(this.state);

    if (this.channel === null) {
      const channel = new BroadcastChannel(LOCK_NAME);
      channel.addEventListener('message', () => this.handOver());
      this.channel = channel;
      void navigator.locks.request(LOCK_NAME, { ifAvailable: true }, lock => this.hold(lock));
    }

    return () => {
      this.listener = null;
    };
  }

  takeOver(): void {
    this.channel?.postMessage(TAKE_OVER_MESSAGE);

    if (this.isWaiting || this.isHeld) {
      return;
    }

    this.isWaiting = true;
    void navigator.locks.request(LOCK_NAME, lock => this.hold(lock));
  }

  private hold(lock: Lock | null): Promise<void> {
    this.isWaiting = false;

    if (lock === null) {
      this.show('heldElsewhere');
      return Promise.resolve();
    }

    this.isHeld = true;
    this.show('held');
    return new Promise(() => undefined);
  }

  private handOver(): void {
    if (!this.isHeld) {
      return;
    }

    this.show('heldElsewhere');
    window.location.reload();
  }

  private show(state: TabLockState): void {
    this.state = state;
    this.listener?.(state);
  }
}
