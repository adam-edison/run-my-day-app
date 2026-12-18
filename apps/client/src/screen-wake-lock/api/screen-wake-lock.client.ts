import type { HeldScreenWakeLock, ScreenWakeLockInterface } from '../screen-wake-lock.domain';

export class ScreenWakeLockClient implements ScreenWakeLockInterface {
  async keepScreenOn(): Promise<HeldScreenWakeLock | null> {
    return null;
  }

  onPageShown(): () => void {
    return () => undefined;
  }
}
