import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toStepTimeLeft } from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  readEndText,
  startStoppableRun,
  toSentTimes,
  waitingForDone,
} from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('extending the current step', () => {
  it('ends the countdown of Pack gym bag, 5 min, at 12 min when you extend it by 5 min at +2:00 overtime', async () => {
    const packGymBag = waitingForDone(toTask('Pack gym bag', 5 * 60));
    const { actor, markStepDone } = startStoppableRun([packGymBag]);
    await vi.advanceTimersByTimeAsync(7 * MINUTE);

    actor.send({ type: 'extended', addedSeconds: 300 });
    const extended = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    const afterExtension = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(extended.isOvertime).toBe(false);
    expect(new Date(extended.currentEndsAt).toISOString()).toBe('2026-12-16T12:12:00.000Z');
    expect(afterExtension.isOvertime).toBe(true);
    expect(Date.now() - afterExtension.currentEndsAt).toBe(MINUTE);
    expect(toSentTimes(markStepDone)).toEqual([13 * 60]);
    actor.stop();
  });

  it('makes loop 1 of Plank 1 min 30 s with an extension of 30 s, and leaves loops 2 and 3 at 1 min', async () => {
    const task = toTask('Plank', 60);
    const plank = { ...task, steps: task.steps.map(step => ({ ...step, loopCount: 3 })) };
    const { actor, markStepDone } = startStoppableRun([plank]);
    await vi.advanceTimersByTimeAsync(0);

    actor.send({ type: 'extended', addedSeconds: 30 });
    await vi.advanceTimersByTimeAsync(89 * SECOND);
    const loopBefore = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(SECOND);
    const loopAfter = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(loopBefore.steps[loopBefore.currentIndex]?.loopNumber).toBe(1);
    expect(loopAfter.steps[loopAfter.currentIndex]?.loopNumber).toBe(2);
    expect(new Date(loopAfter.currentEndsAt).toISOString()).toBe('2026-12-16T12:02:30.000Z');
    expect(toSentTimes(markStepDone)).toEqual([90, 60, 60]);
    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('complete');
    actor.stop();
  });

  it('ends Dishes, 10 min, after 12 min with two extensions of 1 min, and records its estimate as 10 min', async () => {
    const tasks = [toTask('Dishes', 10 * 60), toTask('Counters', 5 * 60)];
    const { actor, markStepDone, runLogApi } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);

    actor.send({ type: 'extended', addedSeconds: 60 });
    actor.send({ type: 'extended', addedSeconds: 60 });
    const extended = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(8 * MINUTE);
    const next = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    expect(extended.currentEndsAt - Date.parse('2026-12-16T12:04:00.000Z')).toBe(8 * MINUTE);
    expect(extended.steps[0]?.estimateSeconds).toBe(600);
    expect(next.steps[next.currentIndex]?.taskTitle).toBe('Counters');
    expect(new Date(next.currentEndsAt).toISOString()).toBe('2026-12-16T12:17:00.000Z');
    expect(toSentTimes(markStepDone)).toEqual([12 * 60, 5 * 60]);
    const [dishesRun] = runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns ?? [];
    expect([dishesRun?.estimateSeconds, dishesRun?.realSeconds]).toEqual([600, 720]);
    actor.stop();
  });

  it('moves the end time from 07:15 to 07:20 with an extension of 5 min', async () => {
    const tasks = [toTask('Dishes', 10 * 60), toTask('Counters', 5 * 60)];
    const { actor } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    const before = readEndText(actor);

    actor.send({ type: 'extended', addedSeconds: 300 });

    expect([before, readEndText(actor)]).toEqual(['07:15', '07:20']);
    actor.stop();
  });

  it('leaves Counters at 5 min when the extension comes after the time of Dishes ran out, before its late timer', async () => {
    const tasks = [toTask('Dishes', 10 * 60), toTask('Counters', 5 * 60)];
    const { actor, markStepDone } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    vi.setSystemTime(new Date('2026-12-16T12:10:01.000Z'));

    actor.send({ type: 'extended', addedSeconds: 60 });
    const state = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(0);

    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Counters');
    expect(new Date(state.currentEndsAt).toISOString()).toBe('2026-12-16T12:15:00.000Z');
    expect(toSentTimes(markStepDone)).toEqual([10 * 60]);
    actor.stop();
  });

  it('still runs Dishes, 10 min, an hour later when six extensions of 99h 99m 99s add more than 25 days', async () => {
    const tasks = [toTask('Dishes', 10 * 60), toTask('Counters', 5 * 60)];
    const { actor, markStepDone } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(0);

    for (let count = 0; count < 6; count += 1) {
      actor.send({ type: 'extended', addedSeconds: 362_439 });
    }
    await vi.advanceTimersByTimeAsync(60 * MINUTE);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Dishes');
    expect(state.currentEndsAt - Date.now()).toBe((2_175_234 - 3600) * SECOND);
    expect(toSentTimes(markStepDone)).toEqual([]);
    actor.stop();
  });

  it('ends Dishes at 12:10 and not at 12:08 when the clock moves back from 12:06 to 12:04', async () => {
    const tasks = [toTask('Dishes', 10 * 60), toTask('Counters', 5 * 60)];
    const { actor, markStepDone } = startStoppableRun(tasks);
    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    vi.setSystemTime(new Date('2026-12-16T12:04:00.000Z'));

    await vi.advanceTimersByTimeAsync(6 * MINUTE - SECOND);
    const before = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(SECOND);
    const after = toRoutineRunState(actor.getSnapshot());

    expect(before.steps[before.currentIndex]?.taskTitle).toBe('Dishes');
    expect(after.steps[after.currentIndex]?.taskTitle).toBe('Counters');
    expect(new Date().toISOString()).toBe('2026-12-16T12:10:00.000Z');
    expect(toSentTimes(markStepDone)).toEqual([10 * 60]);
    actor.stop();
  });

  it('shows 1:00 at +2:00 overtime extended by 1 min when the clock of the screen is a quarter of a second behind', async () => {
    const packGymBag = waitingForDone(toTask('Pack gym bag', 5 * 60));
    const { actor } = startStoppableRun([packGymBag]);
    await vi.advanceTimersByTimeAsync(7 * MINUTE);

    actor.send({ type: 'extended', addedSeconds: 60 });
    const state = toRoutineRunState(actor.getSnapshot());

    expect(toStepTimeLeft(state, Date.now() - 250)).toBe(MINUTE);
    expect(toStepTimeLeft(state, Date.now() + SECOND)).toBe(59 * SECOND);
    actor.stop();
  });
});

describe('extending a paused step', () => {
  it('keeps Dishes paused with 11 min left at 07:06, and resumes it at 07:14 when its 10-minute pause runs out', async () => {
    vi.setSystemTime(new Date('2026-12-16T07:00:00.000Z'));
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 600 });
    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    actor.send({ type: 'extended', addedSeconds: 300 });
    await vi.advanceTimersByTimeAsync(8 * MINUTE - SECOND);
    const paused = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(SECOND);
    const resumed = toRoutineRunState(actor.getSnapshot());

    expect(paused.phase).toBe('paused');
    expect(paused.currentEndsAt - (paused.pausedAt ?? 0)).toBe(11 * MINUTE);
    expect(new Date().toISOString()).toBe('2026-12-16T07:14:00.000Z');
    expect(resumed.phase).toBe('running');
    expect(resumed.currentEndsAt - Date.now()).toBe(11 * MINUTE);
    actor.stop();
  });

  it('stays paused after 3 hours when the pause has no length, and counts down from 7 min once you resume', async () => {
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'paused' });

    actor.send({ type: 'extended', addedSeconds: 60 });
    await vi.advanceTimersByTimeAsync(180 * MINUTE);
    const paused = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'resumed' });
    const resumed = toRoutineRunState(actor.getSnapshot());

    expect(paused.phase).toBe('paused');
    expect(resumed.currentEndsAt - Date.now()).toBe(7 * MINUTE);
    actor.stop();
  });

  it('gives Pack gym bag 1 min when you extend it by 1 min while it is paused at +2:00 overtime', async () => {
    const packGymBag = waitingForDone(toTask('Pack gym bag', 5 * 60));
    const { actor } = startStoppableRun([packGymBag]);
    await vi.advanceTimersByTimeAsync(7 * MINUTE);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(3 * MINUTE);

    actor.send({ type: 'extended', addedSeconds: 60 });
    const paused = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'resumed' });
    const resumed = toRoutineRunState(actor.getSnapshot());

    expect([paused.phase, paused.isOvertime]).toEqual(['paused', false]);
    expect(paused.currentEndsAt - (paused.pausedAt ?? 0)).toBe(MINUTE);
    expect([resumed.phase, resumed.isOvertime]).toEqual(['running', false]);
    expect(resumed.currentEndsAt - Date.now()).toBe(MINUTE);
    actor.stop();
  });

  it('runs with 2 min left when the extension comes 5 min after a pause ran out, before its late timer', async () => {
    const { actor } = startStoppableRun([toTask('Dishes', 10 * 60)]);
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    actor.send({ type: 'paused', lengthSeconds: 600 });
    vi.setSystemTime(new Date('2026-12-16T12:19:00.000Z'));

    actor.send({ type: 'extended', addedSeconds: 60 });
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.phase).toBe('running');
    expect(state.pausedAt).toBeNull();
    expect(state.currentEndsAt - Date.now()).toBe(2 * MINUTE);
    actor.stop();
  });
});
