import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toRunEndedEvents } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  reopenKeptRun,
  startKeptRun,
  startStoppableRun,
  toRunStore,
  toSentTimes,
  waitingForDone,
} from '../_fixtures/routine-run/routine-run';

const eventMemory = { blocks: [], toldEventIds: [] };

const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('an extended step across app downtime', () => {
  it('keeps Dishes at 11 min left when the app closes right after an extension of 5 min and opens 30 min later', async () => {
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Dishes', 10 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'extended', addedSeconds: 300 });
    actor.stop();
    await vi.advanceTimersByTimeAsync(30 * MINUTE);

    const { actor: reopened, runLogApi } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(reopened.getSnapshot());
    const leftAtReopen = state.currentEndsAt - Date.now();
    await vi.advanceTimersByTimeAsync(11 * MINUTE);

    expect(leftAtReopen).toBe(11 * MINUTE);
    const record = runLogApi.recordRunEnd.mock.calls[0]?.[0];
    expect(record?.stepRuns.map(stepRun => stepRun.realSeconds)).toEqual([15 * 60]);
    expect(record?.extensions.map(({ occurredAt }) => occurredAt)).toEqual([
      '2026-12-16T12:04:00.000Z',
    ]);
    reopened.stop();
  });

  it('extends Dishes from 6 to 7 min left when the saved run comes from an app version without extensions', async () => {
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Dishes', 10 * 60)], runStore);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'pageHidden' });
    actor.stop();
    const { runs: savedRuns } = await runStore.readRuns();
    const olderRuns = savedRuns.map(run => {
      const olderRun = { ...run };
      delete olderRun.extendedMilliseconds;
      delete olderRun.extensions;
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
    await vi.advanceTimersByTimeAsync(0);
    const before = toRoutineRunState(reopened.getSnapshot());
    reopened.send({ type: 'extended', addedSeconds: 60 });
    const after = toRoutineRunState(reopened.getSnapshot());

    expect(before.currentEndsAt - Date.now()).toBe(6 * MINUTE);
    expect(after.currentEndsAt - Date.now()).toBe(7 * MINUTE);
    reopened.stop();
  });
});

describe('the extensions in the record of a run', () => {
  it('records every extension with its step, its time, and the time added', async () => {
    const dishes = toTask('Dishes', 10 * 60);
    const counters = toTask('Counters', 5 * 60);
    const { actor, runLogApi } = startStoppableRun([dishes, counters]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'extended', addedSeconds: 60 });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'extended', addedSeconds: 30 });
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'extended', addedSeconds: 5400 });
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0].extensions).toEqual([
      {
        taskId: dishes.id,
        stepId: dishes.steps[0]?.id,
        occurredAt: '2026-12-16T12:04:00.000Z',
        addedSeconds: 60,
      },
      {
        taskId: dishes.id,
        stepId: dishes.steps[0]?.id,
        occurredAt: '2026-12-16T12:05:00.000Z',
        addedSeconds: 30,
      },
      {
        taskId: counters.id,
        stepId: counters.steps[0]?.id,
        occurredAt: '2026-12-16T12:06:00.000Z',
        addedSeconds: 5400,
      },
    ]);
    actor.stop();
  });

  it('records the extension of a run you stop, and the next run starts Dishes with its full 10 min', async () => {
    const dishes = toTask('Dishes', 10 * 60);
    const { actor, runLogApi } = startStoppableRun([dishes]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'extended', addedSeconds: 60 });
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const record = runLogApi.recordRunEnd.mock.calls[0]?.[0];
    const { source } = toRoutineRunState(actor.getSnapshot());
    actor.send({
      type: 'runRequested',
      source,
      runId: '1d2e3f4a-5b6c-4d7e-8f9a-0b1c2d3e4f5a',
    });
    await vi.advanceTimersByTimeAsync(0);
    const nextRun = toRoutineRunState(actor.getSnapshot());

    expect(record?.outcome).toBe('incomplete');
    expect(record?.extensions.map(({ addedSeconds }) => addedSeconds)).toEqual([60]);
    expect(nextRun.phase).toBe('running');
    expect(nextRun.currentEndsAt - Date.now()).toBe(10 * MINUTE);
    actor.stop();
  });

  it('builds an Extended event on the step with the 5 min added, before the end of the run', () => {
    const events = toRunEndedEvents({
      runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
      routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      routineName: 'Morning routine',
      endedAt: '2026-03-03T07:24:00.000Z',
      outcome: 'complete',
      stepRuns: [],
      pauseChanges: [],
      extensions: [
        {
          taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
          stepId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
          occurredAt: '2026-03-03T07:07:00.000Z',
          addedSeconds: 300,
        },
      ],
    });

    expect(events.map(event => event.eventType)).toEqual(['extended', 'runEnded']);
    expect(events[0]).toEqual({
      occurredAt: '2026-03-03T07:07:00.000Z',
      itemType: 'step',
      itemId: '5d6e7f8a-9b0c-4d1e-8f2a-3b4c5d6e7f8a',
      eventType: 'extended',
      changes: {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
        addedSeconds: 300,
      },
    });
  });
});

describe('the time spent on an extended step', () => {
  it('spends 15 min on Dishes, 10 min, with a pause of 5 min, 2 min added during it, and 3 min of overtime', async () => {
    const dishes = waitingForDone(toTask('Dishes', 10 * 60));
    const { actor, markStepDone, runLogApi } = startStoppableRun([dishes]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    actor.send({ type: 'extended', addedSeconds: 120 });
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(11 * MINUTE);
    const { isOvertime } = toRoutineRunState(actor.getSnapshot());

    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    const [record] = runLogApi.recordRunEnd.mock.calls[0] ?? [];
    expect(new Date().toISOString()).toBe('2026-12-16T12:20:00.000Z');
    expect(isOvertime).toBe(true);
    expect(toSentTimes(markStepDone)).toEqual([15 * 60]);
    expect(record?.stepRuns.map(stepRun => stepRun.realSeconds)).toEqual([15 * 60]);
    actor.stop();
  });
});
