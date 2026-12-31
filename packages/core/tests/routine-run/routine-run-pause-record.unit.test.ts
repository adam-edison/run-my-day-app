import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  reopenKeptRun,
  startKeptRun,
  startStoppableRun,
  toRunStore,
} from '../_fixtures/routine-run/routine-run';

const eventMemory = { blocks: [], toldEventIds: [] };

const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T09:56:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a timed pause across app downtime', () => {
  it('is still paused at 14:30 and resumes at 14:40 when the app stops during a pause from 14:10 for 30 min', async () => {
    vi.setSystemTime(new Date('2026-12-16T14:00:00.000Z'));
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Laundry', 40 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 1800 });
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T14:30:00.000Z'));

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const atReopen = toRoutineRunState(reopened.getSnapshot());
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const atPauseEnd = toRoutineRunState(reopened.getSnapshot());

    expect(atReopen.phase).toBe('paused');
    expect(atPauseEnd.phase).toBe('running');
    expect(atPauseEnd.currentEndsAt - Date.now()).toBe(30 * MINUTE);
    reopened.stop();
  });

  it('shows Laundry with 10 of 40 min left at 15:00 when its pause ended at 14:40 while the app was closed, and records the resume at 14:40', async () => {
    vi.setSystemTime(new Date('2026-12-16T14:00:00.000Z'));
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Laundry', 40 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 1800 });
    actor.stop();
    vi.setSystemTime(new Date('2026-12-16T15:00:00.000Z'));

    const { actor: reopened, runLogApi } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());
    const leftAtReopen = state.currentEndsAt - Date.now();
    reopened.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(state.phase).toBe('running');
    expect(leftAtReopen).toBe(10 * MINUTE);
    const pauseChanges = runLogApi.recordRunEnd.mock.calls[0]?.[0].pauseChanges;
    expect(pauseChanges?.map(({ type, occurredAt }) => [type, occurredAt])).toEqual([
      ['paused', '2026-12-16T14:10:00.000Z'],
      ['resumed', '2026-12-16T14:40:00.000Z'],
    ]);
    reopened.stop();
  });

  it('keeps Laundry paused with 30 min left when the saved run comes from an app version without timed pauses', async () => {
    vi.setSystemTime(new Date('2026-12-16T14:00:00.000Z'));
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Laundry', 40 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    actor.send({ type: 'paused' });
    actor.stop();
    const { runs: savedRuns } = await runStore.readRuns();
    const olderRuns = savedRuns.map(run => {
      const olderRun = { ...run };
      delete olderRun.pauseSeconds;
      delete olderRun.pauseChanges;
      return olderRun;
    });
    runStore.readRuns.mockResolvedValue({
      runs: olderRuns,
      background: [],
      eventMemory,
      elsewhere: null,
    });
    runStore.readNewestRuns.mockResolvedValue({
      runs: olderRuns,
      background: [],
      eventMemory,
      elsewhere: null,
    });

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    const paused = toRoutineRunState(reopened.getSnapshot());
    reopened.send({ type: 'resumed' });
    const resumed = toRoutineRunState(reopened.getSnapshot());

    expect(paused.phase).toBe('paused');
    expect(resumed.phase).toBe('running');
    expect(resumed.currentEndsAt - Date.now()).toBe(30 * MINUTE);
    reopened.stop();
  });
});

describe('the pauses in the record of a run', () => {
  it('records every pause with its length, and a resume by Resume, by Done, and at the set end', async () => {
    const dishes = toTask('Dishes', 30 * 60);
    const counters = toTask('Counters', 5 * 60);
    const { actor, runLogApi } = startStoppableRun([dishes, counters]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 1200 });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 60 });
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    const record = runLogApi.recordRunEnd.mock.calls[0]?.[0];
    expect(record?.outcome).toBe('complete');
    expect(record?.pauseChanges).toMatchObject([
      {
        type: 'paused',
        taskId: dishes.id,
        occurredAt: '2026-12-16T10:00:00.000Z',
        lengthSeconds: null,
      },
      { type: 'resumed', taskId: dishes.id, occurredAt: '2026-12-16T10:01:00.000Z' },
      {
        type: 'paused',
        taskId: dishes.id,
        occurredAt: '2026-12-16T10:02:00.000Z',
        lengthSeconds: 600,
      },
      {
        type: 'paused',
        taskId: dishes.id,
        occurredAt: '2026-12-16T10:03:00.000Z',
        lengthSeconds: 1200,
      },
      { type: 'resumed', taskId: dishes.id, occurredAt: '2026-12-16T10:04:00.000Z' },
      {
        type: 'paused',
        taskId: counters.id,
        occurredAt: '2026-12-16T10:05:00.000Z',
        lengthSeconds: 60,
      },
      { type: 'resumed', taskId: counters.id, occurredAt: '2026-12-16T10:06:00.000Z' },
    ]);
    actor.stop();
  });

  it('records the pause and no resume when the run is stopped during a 10-minute pause', async () => {
    const { actor, runLogApi } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(20 * MINUTE);

    const record = runLogApi.recordRunEnd.mock.calls[0]?.[0];
    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('stopped');
    expect(record?.outcome).toBe('incomplete');
    expect(record?.pauseChanges.map(change => change.type)).toEqual(['paused']);
    actor.stop();
  });
});
