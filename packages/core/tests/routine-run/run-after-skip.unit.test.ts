import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toRunOutline } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  readEndText,
  reopenKeptRun,
  startKeptRun,
  startStoppableRun,
  toRunStore,
  waitingForDone,
} from '../_fixtures/routine-run/routine-run';
import { toCleanKitchen } from '../_fixtures/routine-run/skip-tasks';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the run after a skip', () => {
  it('moves the end time from 07:35 to 07:25 when you skip Dishes, 10 min, at its start', async () => {
    const tasks = [toTask('Dishes', 600), toTask('Counters', 300), toTask('Floor', 1200)];
    const { actor } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(0);
    const before = readEndText(actor);

    actor.send({ type: 'stepSkipped' });

    expect([before, readEndText(actor)]).toEqual(['07:35', '07:25']);
    actor.stop();
  });

  it('ends a pause, and starts the next step with its full time', async () => {
    const { actor, runLogApi } = startStoppableRun([toTask('Dishes', 600), toTask('Floor', 300)]);
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'stepSkipped' });
    const state = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(state).toMatchObject({ phase: 'running', currentIndex: 1, pausedAt: null });
    expect(new Date(state.currentEndsAt).toISOString()).toBe('2026-12-14T12:08:00.000Z');
    const pauses = runLogApi.recordRunEnd.mock.calls[0]?.[0].pauseChanges;
    expect(pauses?.map(change => [change.type, change.occurredAt])).toEqual([
      ['paused', '2026-12-14T12:02:00.000Z'],
      ['resumed', '2026-12-14T12:03:00.000Z'],
    ]);
    actor.stop();
  });

  it('starts the next step when you skip a step in overtime', async () => {
    const dishes = waitingForDone(toTask('Dishes', 60));
    const { actor } = startStoppableRun([dishes, toTask('Floor', 300)]);
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    const { isOvertime } = toRoutineRunState(actor.getSnapshot());

    actor.send({ type: 'stepSkipped' });

    expect(isOvertime).toBe(true);
    expect(toRoutineRunState(actor.getSnapshot())).toMatchObject({
      currentIndex: 1,
      isOvertime: false,
    });
    actor.stop();
  });

  it('records one skip with no real time for each step that the skipped task had left', async () => {
    const { actor, runLogApi } = startStoppableRun([toCleanKitchen()]);
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    actor.send({ type: 'taskSkipped' });
    await vi.advanceTimersByTimeAsync(0);

    const stepRuns = runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns;
    const rows = stepRuns?.map(run => [run.stepId, run.startedAt, run.realSeconds, run.outcome]);
    expect(rows).toEqual([
      ['dishes', '2026-12-14T12:00:00.000Z', 60, 'done'],
      ['counters', '2026-12-14T12:01:00.000Z', 0, 'skipped'],
      ['floor', '2026-12-14T12:02:00.000Z', 0, 'skipped'],
    ]);
    actor.stop();
  });

  it('marks a skipped step and a skipped task as skipped, and a task with a done step as done', async () => {
    const tasks = [toCleanKitchen(), toTask('Fix sink', 600), toTask('Stretch', 300)];
    const { actor } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'doneConfirmed' });
    actor.send({ type: 'stepSkipped' });
    const duringKitchen = toRunOutline(toRoutineRunState(actor.getSnapshot()), new Set());
    actor.send({ type: 'stepSkipped' });
    actor.send({ type: 'taskSkipped' });
    const atStretch = toRunOutline(toRoutineRunState(actor.getSnapshot()), new Set());

    expect(duringKitchen.map(line => [line.name, line.phase, line.detail])).toEqual([
      ['Clean kitchen', 'left', '3 steps'],
      ['Dishes', 'done', ''],
      ['Counters', 'skipped', 'skipped'],
      ['Floor', 'current', ''],
      ['Fix sink', 'left', '1 step'],
      ['Stretch', 'left', '1 step'],
    ]);
    expect(atStretch.map(line => [line.name, line.phase, line.detail])).toEqual([
      ['Clean kitchen', 'done', '3 steps'],
      ['Fix sink', 'skipped', 'skipped'],
      ['Stretch', 'left', '1 step'],
      ['Do it', 'current', ''],
    ]);
    actor.stop();
  });

  it('still marks Dishes as skipped after a reload', async () => {
    const runStore = toRunStore();
    const { actor } = startKeptRun([toTask('Dishes', 600), toTask('Floor', 300)], runStore);
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'stepSkipped' });
    actor.stop();

    const reopened = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);

    expect(toRoutineRunState(reopened.actor.getSnapshot())).toMatchObject({
      currentIndex: 1,
      skippedIndexes: [0],
    });
    reopened.actor.stop();
  });
});
