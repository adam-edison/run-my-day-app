import type {
  HeldScreenWakeLock,
  ScreenWakeLockInterface,
} from '../../../src/screen-wake-lock/screen-wake-lock.domain';

export class ScreenWakeLockFake implements ScreenWakeLockInterface {
  readonly events: string[] = [];
  isRefusing: boolean;
  private readonly pageShownListeners = new Set<() => void>();

  constructor(isRefusing = false) {
    this.isRefusing = isRefusing;
  }

  async keepScreenOn(): Promise<HeldScreenWakeLock | null> {
    if (this.isRefusing) {
      this.events.push('refused');
      return null;
    }

    const number = this.events.filter(event => event.startsWith('taken')).length + 1;
    this.events.push(`taken ${number}`);
    return { release: () => this.events.push(`released ${number}`) };
  }

  onPageShown(listener: () => void): () => void {
    this.pageShownListeners.add(listener);
    return () => this.pageShownListeners.delete(listener);
  }

  showPage(): void {
    this.pageShownListeners.forEach(listener => listener());
  }
}
