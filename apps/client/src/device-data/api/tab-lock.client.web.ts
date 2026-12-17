import type { TabLockInterface, TabLockListener } from '../device-data.domain';

const LOCK_NAME = 'run-my-day-device-data';
const TAKE_OVER_MESSAGE = 'takeOver';

export class TabLockClient implements TabLockInterface {
  private listener: TabLockListener | null = null;
  private channel: BroadcastChannel | null = null;
  private release: (() => void) | null = null;
  private isWaiting = false;

  start(listener: TabLockListener): () => void {
    const channel = new BroadcastChannel(LOCK_NAME);
    channel.addEventListener('message', () => this.handOver());
    this.listener = listener;
    this.channel = channel;
    void navigator.locks.request(LOCK_NAME, { ifAvailable: true }, lock => this.hold(lock));

    return () => {
      this.listener = null;
      this.channel = null;
      channel.close();
      this.release?.();
      this.release = null;
    };
  }

  takeOver(): void {
    this.channel?.postMessage(TAKE_OVER_MESSAGE);

    if (this.isWaiting || this.release !== null) {
      return;
    }

    this.isWaiting = true;
    void navigator.locks.request(LOCK_NAME, lock => this.hold(lock));
  }

  private hold(lock: Lock | null): Promise<void> {
    this.isWaiting = false;
    const { listener } = this;

    if (listener === null || lock === null) {
      listener?.('heldElsewhere');
      return Promise.resolve();
    }

    listener('held');
    return new Promise(resolve => {
      this.release = resolve;
    });
  }

  private handOver(): void {
    if (this.release === null) {
      return;
    }

    this.listener?.('heldElsewhere');
    window.location.reload();
  }
}
