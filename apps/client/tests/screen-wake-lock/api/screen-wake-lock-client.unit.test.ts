import { describe, expect, it, vi } from 'vitest';

import { ScreenWakeLockClient } from '../../../src/screen-wake-lock/api/screen-wake-lock.client.web';

describe('screen wake lock in the browser', () => {
  it('takes a screen lock, and releases it', async () => {
    const release = vi.fn().mockResolvedValue(undefined);
    const request = vi.fn().mockResolvedValue({ release });
    vi.stubGlobal('navigator', { wakeLock: { request } });

    const lock = await new ScreenWakeLockClient().keepScreenOn();
    lock?.release();

    expect(request.mock.calls).toEqual([['screen']]);
    expect(release).toHaveBeenCalledOnce();
  });

  it('gives no lock when the browser refuses it', async () => {
    const request = vi.fn().mockRejectedValue(new Error('Not allowed'));
    vi.stubGlobal('navigator', { wakeLock: { request } });

    await expect(new ScreenWakeLockClient().keepScreenOn()).resolves.toBeNull();
  });

  it('gives no lock in a browser without screen locks', async () => {
    vi.stubGlobal('navigator', {});

    await expect(new ScreenWakeLockClient().keepScreenOn()).resolves.toBeNull();
  });

  it('reports the page only when it is shown, until the listener is removed', () => {
    const page = Object.assign(new EventTarget(), { visibilityState: 'hidden' });
    vi.stubGlobal('document', page);
    const listener = vi.fn();
    const removeListener = new ScreenWakeLockClient().onPageShown(listener);

    page.dispatchEvent(new Event('visibilitychange'));
    const callsWhileHidden = listener.mock.calls.length;
    page.visibilityState = 'visible';
    page.dispatchEvent(new Event('visibilitychange'));
    const callsWhenShown = listener.mock.calls.length;
    removeListener();
    page.dispatchEvent(new Event('visibilitychange'));

    expect([callsWhileHidden, callsWhenShown, listener.mock.calls.length]).toEqual([0, 1, 1]);
  });
});
