import type { HeldScreenWakeLock, ScreenWakeLockInterface } from '../screen-wake-lock.domain';

export class ScreenWakeLockClient implements ScreenWakeLockInterface {
  async keepScreenOn(): Promise<HeldScreenWakeLock | null> {
    if (!('wakeLock' in navigator)) {
      return null;
    }

    try {
      const sentinel = await navigator.wakeLock.request('screen');
      return { release: () => void sentinel.release().catch(() => undefined) };
    } catch {
      return null;
    }
  }

  onPageShown(listener: () => void): () => void {
    const showWhenVisible = toVisibleListener(listener);
    document.addEventListener('visibilitychange', showWhenVisible);
    return () => document.removeEventListener('visibilitychange', showWhenVisible);
  }
}

function toVisibleListener(listener: () => void) {
  return () => {
    if (document.visibilityState === 'visible') {
      listener();
    }
  };
}
