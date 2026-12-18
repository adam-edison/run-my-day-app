import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { HealthCheckResult } from '../../src/health/health';
import { HealthApiStub, readState, startConnection } from '../_fixtures/connection/connection';

const running: HealthCheckResult = { type: 'running', version: '1.0.0' };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('connection machine', () => {
  it('is connecting before the first health check answers', () => {
    const actor = startConnection(new HealthApiStub('noAnswer'));

    expect(readState(actor)).toEqual({
      status: 'connecting',
      offlineCauses: [],
      hasUnseenCause: false,
    });
  });

  it('stays connecting until 1 second has passed after a quick answer', async () => {
    const actor = startConnection(new HealthApiStub(running));

    await vi.advanceTimersByTimeAsync(999);

    expect(readState(actor).status).toBe('connecting');
  });

  it('is online at 1 second after a quick answer', async () => {
    const actor = startConnection(new HealthApiStub(running));

    await vi.advanceTimersByTimeAsync(1_000);

    expect(readState(actor)).toEqual({
      status: 'online',
      offlineCauses: [],
      hasUnseenCause: false,
    });
  });

  it('is offline at once when the app starts on a device without a network', () => {
    const actor = startConnection(new HealthApiStub('noAnswer'), true);

    expect(readState(actor)).toEqual({
      status: 'offline',
      offlineCauses: ['networkLost'],
      hasUnseenCause: true,
    });
  });

  it('is offline when the device loses the network', async () => {
    const actor = startConnection(new HealthApiStub(running));
    await vi.advanceTimersByTimeAsync(1_000);

    actor.send({ type: 'networkLost' });

    expect(readState(actor).offlineCauses).toEqual(['networkLost']);
  });

  it('reports nothing at 4999 milliseconds when the server does not answer', async () => {
    const actor = startConnection(new HealthApiStub('noAnswer'));

    await vi.advanceTimersByTimeAsync(4_999);

    expect(readState(actor).status).toBe('connecting');
  });

  it('reports a server that is not answering at 5000 milliseconds', async () => {
    const healthApi = new HealthApiStub('noAnswer');
    const actor = startConnection(healthApi);

    await vi.advanceTimersByTimeAsync(5_000);

    expect(readState(actor).offlineCauses).toEqual(['serverNotAnswering']);
    expect(healthApi.signals[0]?.aborted).toBe(true);
  });

  it('reports a server that is not answering when the request fails on a device with a network', async () => {
    const actor = startConnection(new HealthApiStub({ type: 'unreachable' }));

    await vi.advanceTimersByTimeAsync(0);

    expect(readState(actor).offlineCauses).toEqual(['serverNotAnswering']);
  });

  it('reports only the lost network when the request fails on a device without a network', async () => {
    const actor = startConnection(new HealthApiStub({ type: 'unreachable' }), true);

    await vi.advanceTimersByTimeAsync(0);

    expect(readState(actor).offlineCauses).toEqual(['networkLost']);
  });

  it('reports a server problem when the health check answers with an error', async () => {
    const actor = startConnection(new HealthApiStub('failure'));

    await vi.advanceTimersByTimeAsync(0);

    expect(readState(actor).offlineCauses).toEqual(['serverProblem']);
  });

  it('lists the lost network before the server problem', async () => {
    const actor = startConnection(new HealthApiStub('failure'));
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'networkLost' });

    expect(readState(actor).offlineCauses).toEqual(['networkLost', 'serverProblem']);
  });

  it('lists the lost network before the server that is not answering', async () => {
    const actor = startConnection(new HealthApiStub('noAnswer'));
    await vi.advanceTimersByTimeAsync(5_000);

    actor.send({ type: 'networkLost' });

    expect(readState(actor).offlineCauses).toEqual(['networkLost', 'serverNotAnswering']);
  });

  it('checks the health again every 30 seconds', async () => {
    const healthApi = new HealthApiStub(running);
    startConnection(healthApi);

    await vi.advanceTimersByTimeAsync(30_000);

    expect(healthApi.signals).toHaveLength(2);
  });

  it('does not check the health again before 30 seconds', async () => {
    const healthApi = new HealthApiStub(running);
    startConnection(healthApi);

    await vi.advanceTimersByTimeAsync(29_999);

    expect(healthApi.signals).toHaveLength(1);
  });

  it('checks the health again 5 seconds after a server that is not answering', async () => {
    const healthApi = new HealthApiStub({ type: 'unreachable' });
    startConnection(healthApi);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(5_000);

    expect(healthApi.signals).toHaveLength(2);
  });

  it('waits 30 seconds to check again after a lost network', async () => {
    const healthApi = new HealthApiStub({ type: 'unreachable' });
    startConnection(healthApi, true);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(29_999);

    expect(healthApi.signals).toHaveLength(1);
  });

  it('checks the health when the app returns to the foreground', async () => {
    const healthApi = new HealthApiStub(running);
    const actor = startConnection(healthApi);
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'checkRequested' });

    expect(healthApi.signals).toHaveLength(2);
  });

  it('clears a server problem 5 seconds later when the server answers again', async () => {
    const healthApi = new HealthApiStub('failure');
    const actor = startConnection(healthApi);
    await vi.advanceTimersByTimeAsync(0);

    healthApi.answerWith(running);
    await vi.advanceTimersByTimeAsync(5_000);

    expect(readState(actor)).toEqual({
      status: 'online',
      offlineCauses: [],
      hasUnseenCause: false,
    });
  });

  it('is online again right after the network returns', async () => {
    const healthApi = new HealthApiStub({ type: 'unreachable' });
    const actor = startConnection(healthApi, true);
    await vi.advanceTimersByTimeAsync(1_000);

    healthApi.answerWith(running);
    actor.send({ type: 'networkFound' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readState(actor).status).toBe('online');
  });

  it('starts a new check when the network returns during a check', async () => {
    const healthApi = new HealthApiStub('noAnswer');
    const actor = startConnection(healthApi, true);

    actor.send({ type: 'networkFound' });

    expect(healthApi.signals).toHaveLength(2);
    expect(healthApi.signals[0]?.aborted).toBe(true);
  });

  it('marks a reason as seen', async () => {
    const actor = startConnection(new HealthApiStub('noAnswer'), true);

    actor.send({ type: 'causesSeen' });

    expect(readState(actor).hasUnseenCause).toBe(false);
  });

  it('marks a later new reason as unseen', async () => {
    const actor = startConnection(new HealthApiStub('failure'), true);
    actor.send({ type: 'causesSeen' });

    actor.send({ type: 'networkFound' });
    await vi.advanceTimersByTimeAsync(0);

    expect(readState(actor)).toEqual({
      status: 'offline',
      offlineCauses: ['serverProblem'],
      hasUnseenCause: true,
    });
  });

  it('stops checking the health when it stops', async () => {
    const healthApi = new HealthApiStub(running);
    const actor = startConnection(healthApi);

    actor.send({ type: 'stopped' });
    await vi.advanceTimersByTimeAsync(60_000);

    expect(healthApi.signals).toHaveLength(1);
  });
});
