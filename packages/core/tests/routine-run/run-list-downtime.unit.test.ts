import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { toRunStore } from '../_fixtures/routine-run/routine-run';
import { openRunList, readRunList, toRunRequest } from '../_fixtures/routine-run/run-list';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('paused routines across app downtime', () => {
  it('shows Errands running with 14 of 45 min left, and Housework waiting, after 30 min with the app closed', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 45 * 60)],
    };
    const { actor } = openRunList(routines, runStore);
    actor.send(toRunRequest('Housework', 'housework-run'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send(toRunRequest('Errands', 'errands-run'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'closed' });
    actor.stop();
    await vi.advanceTimersByTimeAsync(30 * MINUTE);

    const { actor: reopened } = openRunList(routines, runStore);
    await vi.advanceTimersByTimeAsync(0);
    const { currentEndsAt } = toRoutineRunState(reopened.getSnapshot());

    expect(readRunList(reopened)).toEqual({
      shown: 'Errands',
      phase: 'running',
      waiting: ['Housework'],
      message: null,
    });
    expect(currentEndsAt - Date.now()).toBe(14 * MINUTE);
    reopened.stop();
  });

  it('completes Errands at 07:16 while the app is closed, and Housework still waits for you', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    };
    const { actor } = openRunList(routines, runStore);
    actor.send(toRunRequest('Housework', 'housework-run'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send(toRunRequest('Errands', 'errands-run'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();
    await vi.advanceTimersByTimeAsync(30 * MINUTE);

    const { actor: reopened, runLogApi } = openRunList(routines, runStore);
    await vi.advanceTimersByTimeAsync(SECOND);
    const { currentEndsAt, pausedAt } = toRoutineRunState(reopened.getSnapshot());

    expect(readRunList(reopened)).toMatchObject({ shown: 'Housework', phase: 'paused' });
    expect(currentEndsAt - (pausedAt ?? 0)).toBe(59 * MINUTE);
    expect(runLogApi.recordRunEnd.mock.calls).toMatchObject([
      [{ routineName: 'Errands', endedAt: '2026-12-16T07:16:00.000Z' }],
    ]);
    reopened.stop();
  });

  it('keeps the order in which the routines were paused', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toTask('Vacuum', 60 * 60)],
      Stretch: [toTask('Hamstrings', 20 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    };
    const { actor } = openRunList(routines, runStore);
    actor.send(toRunRequest('Stretch', 'stretch-run'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send(toRunRequest('Housework', 'housework-run'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send(toRunRequest('Errands', 'errands-run'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'runResumed', runId: 'stretch-run' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.stop();

    const { actor: reopened } = openRunList(routines, runStore);
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(reopened)).toMatchObject({
      shown: 'Stretch',
      waiting: ['Housework', 'Errands'],
    });
    reopened.stop();
  });

  it('keeps Housework waiting when Errands is started before the saved routines are read', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toTask('Vacuum', 60 * 60)],
      Errands: [toTask('Buy stamps', 15 * 60)],
    };
    const { actor } = openRunList(routines, runStore);
    actor.send(toRunRequest('Housework', 'housework-run'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'paused' });
    actor.stop();

    const { actor: reopened } = openRunList(routines, runStore);
    reopened.send({
      type: 'runRequested',
      source: { type: 'routine', id: 'Errands' },
      runId: 'errands-run',
    });
    reopened.send({
      type: 'runOpened',
      source: { type: 'routine', id: 'Errands' },
      runId: 'opened-run',
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readRunList(reopened)).toEqual({
      shown: 'Errands',
      phase: 'running',
      waiting: ['Housework'],
      message: null,
    });
    reopened.stop();
  });
});
