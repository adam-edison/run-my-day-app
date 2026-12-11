import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { createHealthStore, type HealthCheckResult } from '../../src/health/health';

describe('health store', () => {
  it('checks on subscription and exposes the running server version', async () => {
    const checkHealth = vi.fn().mockResolvedValue({ kind: 'running', version: '1.2.3' });
    const store = createHealthStore({ checkHealth });

    expect(store.getSnapshot().phase).toBe('checking');
    expect(checkHealth).not.toHaveBeenCalled();

    onTestFinished(store.subscribe(vi.fn()));

    expect(checkHealth).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal));
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'running', version: '1.2.3' })
    );
  });

  it('reports an unreachable server when the request fails', async () => {
    const checkHealth = vi.fn().mockResolvedValue({ kind: 'unreachable' });
    const store = createHealthStore({ checkHealth });
    onTestFinished(store.subscribe(vi.fn()));

    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('unreachable'));
  });

  it('exposes the original unexpected error', async () => {
    const error = new Error('Invalid health response');
    const checkHealth = vi.fn().mockRejectedValue(error);
    const store = createHealthStore({ checkHealth });
    onTestFinished(store.subscribe(vi.fn()));

    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('failed'));
    expect(store.getSnapshot().error).toBe(error);
  });

  it('aborts when the last subscriber leaves and ignores that result after a remount', async () => {
    let answerFirst!: (result: HealthCheckResult) => void;
    const first = new Promise<HealthCheckResult>(resolve => {
      answerFirst = resolve;
    });
    let answerSecond!: (result: HealthCheckResult) => void;
    const second = new Promise<HealthCheckResult>(resolve => {
      answerSecond = resolve;
    });
    const checkHealth = vi
      .fn<(signal: AbortSignal) => Promise<HealthCheckResult>>()
      .mockReturnValueOnce(first)
      .mockReturnValueOnce(second);
    const store = createHealthStore({ checkHealth });
    const unsubscribeFirst = store.subscribe(vi.fn());
    const unsubscribeLast = store.subscribe(vi.fn());
    onTestFinished(unsubscribeFirst);
    onTestFinished(unsubscribeLast);

    const [call] = checkHealth.mock.calls;
    const signal = call?.[0];
    unsubscribeFirst();
    unsubscribeFirst();

    expect(signal?.aborted).toBe(false);
    unsubscribeLast();

    expect(signal?.aborted).toBe(true);
    const listener = vi.fn();
    onTestFinished(store.subscribe(listener));

    expect(checkHealth).toHaveBeenCalledTimes(2);
    listener.mockClear();
    answerFirst({ kind: 'running', version: '1.2.3' });
    await first;

    expect(store.getSnapshot().phase).toBe('checking');
    expect(listener).not.toHaveBeenCalled();

    answerSecond({ kind: 'running', version: '2.0.0' });
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'running', version: '2.0.0' })
    );
  });
});
