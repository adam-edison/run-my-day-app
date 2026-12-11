import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { createHealthMachine, type HealthCheckResult } from '../../src/health/health';

describe('health machine', () => {
  it('checks when the actor starts and exposes the running server version', async () => {
    const checkHealth = vi.fn().mockResolvedValue({ type: 'running', version: '1.2.3' });
    const machine = createHealthMachine({ checkHealth });
    const inspect = vi.fn();
    const actor = createActor(machine, { inspect });

    expect(actor.getSnapshot().value).toBe('checking');
    expect(checkHealth).not.toHaveBeenCalled();

    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    expect(checkHealth).toHaveBeenCalledExactlyOnceWith(expect.any(AbortSignal));
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({ value: 'running', context: { version: '1.2.3' } })
    );
    expect(inspect).toHaveBeenCalledWith(
      expect.objectContaining({
        type: '@xstate.event',
        actorRef: actor,
        event: { type: 'serverRunning', version: '1.2.3' },
      })
    );
  });

  it('reports an unreachable server when the check returns unreachable', async () => {
    const checkHealth = vi.fn().mockResolvedValue({ type: 'unreachable' });
    const machine = createHealthMachine({ checkHealth });
    const inspect = vi.fn();
    const actor = createActor(machine, { inspect });
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('unreachable'));
    expect(inspect).toHaveBeenCalledWith(
      expect.objectContaining({
        type: '@xstate.event',
        actorRef: actor,
        event: { type: 'serverUnreachable' },
      })
    );
  });

  it('exposes the original unexpected error', async () => {
    const error = new Error('Invalid health response');
    const checkHealth = vi.fn().mockRejectedValue(error);
    const machine = createHealthMachine({ checkHealth });
    const inspect = vi.fn();
    const actor = createActor(machine, { inspect });
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('failed'));
    expect(actor.getSnapshot().context.error).toBe(error);
    expect(inspect).toHaveBeenCalledWith(
      expect.objectContaining({
        type: '@xstate.event',
        actorRef: actor,
        event: { type: 'checkFailed', error },
      })
    );
  });

  it('aborts when the actor stops and ignores its late result after a new actor starts', async () => {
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
    const machine = createHealthMachine({ checkHealth });
    const actor = createActor(machine);
    const firstSubscription = actor.subscribe(vi.fn<() => void>());
    const lastSubscription = actor.subscribe(vi.fn<() => void>());
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    const [call] = checkHealth.mock.calls;
    const signal = call?.[0];
    firstSubscription.unsubscribe();

    expect(signal?.aborted).toBe(false);
    lastSubscription.unsubscribe();
    expect(signal?.aborted).toBe(false);

    actor.stop();

    expect(signal?.aborted).toBe(true);

    const nextActor = createActor(machine);
    const listener = vi.fn();
    nextActor.subscribe(listener);
    nextActor.start();
    onTestFinished(() => {
      nextActor.stop();
    });

    expect(checkHealth).toHaveBeenCalledTimes(2);
    listener.mockClear();
    answerFirst({ type: 'running', version: '1.2.3' });
    await first;

    expect(nextActor.getSnapshot().value).toBe('checking');
    expect(listener).not.toHaveBeenCalled();

    answerSecond({ type: 'running', version: '2.0.0' });
    await vi.waitFor(() =>
      expect(nextActor.getSnapshot()).toMatchObject({
        value: 'running',
        context: { version: '2.0.0' },
      })
    );
  });
});
