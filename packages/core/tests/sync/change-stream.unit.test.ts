import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startChangeStream } from '../_fixtures/sync/started-change-stream';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('change stream', () => {
  it('asks for every change once it is connected, and then passes on each change it hears', async () => {
    const { actor, connections, notices } = startChangeStream();

    actor.send({ type: 'connectRequested' });
    expect(notices).toEqual([]);
    connections[0]?.receive({ type: 'alive' });
    expect(notices).toEqual(['copy', 'comments', 'calendar']);
    connections[0]?.receive({ type: 'changed', area: 'copy' });
    connections[0]?.receive({ type: 'alive' });
    connections[0]?.receive({ type: 'changed', area: 'comments' });

    expect(notices).toEqual(['copy', 'comments', 'calendar', 'copy', 'comments']);
    expect(connections).toHaveLength(1);
  });

  it('connects again one second after the stream ends, and asks for every change it missed', async () => {
    const { actor, connections, notices } = startChangeStream();
    actor.send({ type: 'connectRequested' });
    connections[0]?.receive({ type: 'alive' });

    connections[0]?.end('ended');
    await vi.advanceTimersByTimeAsync(999);
    const connectionsBeforeASecond = connections.length;
    await vi.advanceTimersByTimeAsync(1);
    connections[1]?.receive({ type: 'alive' });

    expect(connectionsBeforeASecond).toBe(1);
    expect(connections).toHaveLength(2);
    expect(notices).toEqual(['copy', 'comments', 'calendar', 'copy', 'comments', 'calendar']);
  });

  it('waits one second and then two seconds while the server cannot be reached', async () => {
    const { actor, connections } = startChangeStream();
    actor.send({ type: 'connectRequested' });

    connections[0]?.fail();
    await vi.advanceTimersByTimeAsync(1000);
    connections[1]?.fail();
    await vi.advanceTimersByTimeAsync(1999);
    const connectionsBeforeTwoSeconds = connections.length;
    await vi.advanceTimersByTimeAsync(1);

    expect(connectionsBeforeTwoSeconds).toBe(2);
    expect(connections).toHaveLength(3);
  });

  it('stays connected while the server sends its signal every 15 seconds', async () => {
    const { actor, connections } = startChangeStream();
    actor.send({ type: 'connectRequested' });
    connections[0]?.receive({ type: 'alive' });

    await vi.advanceTimersByTimeAsync(15_000);
    connections[0]?.receive({ type: 'alive' });
    await vi.advanceTimersByTimeAsync(15_000);
    connections[0]?.receive({ type: 'alive' });
    await vi.advanceTimersByTimeAsync(15_000);

    expect(connections).toHaveLength(1);
    expect(connections[0]?.isClosed()).toBe(false);
  });

  it('closes a stream that is silent for 35 seconds, and connects again', async () => {
    const { actor, connections } = startChangeStream();
    actor.send({ type: 'connectRequested' });
    connections[0]?.receive({ type: 'alive' });

    await vi.advanceTimersByTimeAsync(34_999);
    const isClosedBeforeTheLimit = connections[0]?.isClosed();
    await vi.advanceTimersByTimeAsync(1001);

    expect(isClosedBeforeTheLimit).toBe(false);
    expect(connections[0]?.isClosed()).toBe(true);
    expect(connections).toHaveLength(2);
  });

  it('gives up on a connection that brings no first signal within 10 seconds', async () => {
    const { actor, connections } = startChangeStream();
    actor.send({ type: 'connectRequested' });

    await vi.advanceTimersByTimeAsync(11_000);

    expect(connections[0]?.isClosed()).toBe(true);
    expect(connections).toHaveLength(2);
  });

  it('connects at once when the device is back online during the wait', async () => {
    const { actor, connections } = startChangeStream();
    actor.send({ type: 'connectRequested' });
    connections[0]?.fail();
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'connectRequested' });

    expect(connections).toHaveLength(2);
  });

  it('closes the stream when the user signs out, and does not connect again', async () => {
    const { actor, connections } = startChangeStream();
    actor.send({ type: 'connectRequested' });
    connections[0]?.receive({ type: 'alive' });

    actor.send({ type: 'watchStopped' });
    await vi.advanceTimersByTimeAsync(60_000);

    expect(connections[0]?.isClosed()).toBe(true);
    expect(connections).toHaveLength(1);
  });

  it('does not connect again by itself after the server rejects the session', async () => {
    const { actor, connections } = startChangeStream();
    actor.send({ type: 'connectRequested' });

    connections[0]?.end('sessionRejected');
    await vi.advanceTimersByTimeAsync(60_000);
    const connectionsAfterAMinute = connections.length;
    actor.send({ type: 'connectRequested' });

    expect(connectionsAfterAMinute).toBe(1);
    expect(connections).toHaveLength(2);
  });
});
