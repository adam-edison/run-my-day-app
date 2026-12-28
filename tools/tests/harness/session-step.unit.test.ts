import { describe, expect, it } from 'vitest';

import { chooseSessionStep, chooseStepWithMessage } from '../../harness/stream-session.domain';

const NOW = 1_800_000_000_000;
const RUNNING = {
  id: 'a1b2c3d4',
  sessionId: 'a1b2c3d4-0000',
  name: '#38 Scan folders',
  folder: '/repositories/run-my-day-app-stream-1',
  pid: 501,
  isWorking: false,
  isDone: true,
  hasBackgroundWork: false,
  startedAt: NOW - 600_000,
};

describe('choosing what to do with a stream session', () => {
  it('leaves an idle session that is connected to the phone', () => {
    const view = { session: RUNNING, isConnected: true, isReconnectWaiting: false, now: NOW };

    expect(chooseSessionStep(view)).toBe('leave');
  });

  it('restarts an idle session that lost the phone', () => {
    const view = { session: RUNNING, isConnected: false, isReconnectWaiting: false, now: NOW };

    expect(chooseSessionStep(view)).toBe('restart');
  });

  it('leaves a session in the middle of work, even without the phone and with a reconnect waiting', () => {
    const session = { ...RUNNING, isWorking: true };
    const view = { session, isConnected: false, isReconnectWaiting: true, now: NOW };

    expect(chooseSessionStep(view)).toBe('leave');
  });

  it('restarts a connected idle session when a reconnect waits', () => {
    const view = { session: RUNNING, isConnected: true, isReconnectWaiting: true, now: NOW };

    expect(chooseSessionStep(view)).toBe('restart');
  });

  it('gives a session that started 4 minutes ago time to connect', () => {
    const session = { ...RUNNING, startedAt: NOW - 240_000 };
    const view = { session, isConnected: false, isReconnectWaiting: false, now: NOW };

    expect(chooseSessionStep(view)).toBe('leave');
  });

  it('leaves a session that started 30 seconds ago and has no process yet', () => {
    const session = { ...RUNNING, pid: undefined, isWorking: true, startedAt: NOW - 30_000 };
    const view = { session, isConnected: false, isReconnectWaiting: false, now: NOW };

    expect(chooseSessionStep(view)).toBe('leave');
  });

  it('wakes a session whose process stopped in the middle of work', () => {
    const session = { ...RUNNING, pid: undefined, isWorking: true };
    const view = { session, isConnected: false, isReconnectWaiting: false, now: NOW };

    expect(chooseSessionStep(view)).toBe('wake');
  });

  it('wakes a session that was stopped 30 seconds after it started', () => {
    const session = { ...RUNNING, pid: undefined, startedAt: NOW - 30_000 };
    const view = { session, isConnected: false, isReconnectWaiting: false, now: NOW };

    expect(chooseSessionStep(view)).toBe('wake');
  });

  it('wakes a session that claude no longer lists', () => {
    const view = { session: undefined, isConnected: false, isReconnectWaiting: false, now: NOW };

    expect(chooseSessionStep(view)).toBe('wake');
  });
});

describe('choosing what to do with a stream that has new posts', () => {
  it('delivers the new posts to an idle running session', () => {
    expect(chooseStepWithMessage('leave', { session: RUNNING, hasMessage: true })).toBe('deliver');
  });

  it('keeps the new posts for later when the session is in the middle of work', () => {
    const session = { ...RUNNING, isWorking: true };

    expect(chooseStepWithMessage('leave', { session, hasMessage: true })).toBe('leave');
  });

  it('delivers the new posts with the wake of a session that is not running', () => {
    const session = { ...RUNNING, pid: undefined };

    expect(chooseStepWithMessage('wake', { session, hasMessage: true })).toBe('deliver');
  });

  it('restarts a session that lost the phone, and keeps the new posts for the next check', () => {
    expect(chooseStepWithMessage('restart', { session: RUNNING, hasMessage: true })).toBe(
      'restart'
    );
  });

  it('takes the session step when there are no new posts', () => {
    expect(chooseStepWithMessage('leave', { session: RUNNING, hasMessage: false })).toBe('leave');
  });
});
