import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  toOvertimeLabel,
  toOvertimeText,
  toRoutineRunState,
} from '../../src/routine-run/routine-run';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  startRun,
  toMarkedDone,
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

describe('a step with wait for done', () => {
  it('counts Pack gym bag, 5 min, into overtime and records 7:15 when you confirm done at +2:15', async () => {
    const packGymBag = waitingForDone(toTask('Pack gym bag', 5 * 60));
    const putOnShoes = toTask('Put on shoes', 60);
    const markStepDone = toMarkedDone(packGymBag);
    const actor = startRun([packGymBag, putOnShoes], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(7 * MINUTE + 15 * SECOND);
    const inOvertime = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const afterDone = toRoutineRunState(actor.getSnapshot());

    expect(inOvertime.steps[inOvertime.currentIndex]?.taskTitle).toBe('Pack gym bag');
    expect(inOvertime.isOvertime).toBe(true);
    expect(Date.now() - inOvertime.currentEndsAt).toBe(2 * MINUTE + 15 * SECOND);
    expect(toSentTimes(markStepDone)).toEqual([7 * 60 + 15]);
    expect(afterDone.steps[afterDone.currentIndex]?.taskTitle).toBe('Put on shoes');
    expect(afterDone.isOvertime).toBe(false);
    expect(afterDone.currentEndsAt - Date.now()).toBe(MINUTE);
    actor.stop();
  });

  it('keeps the last step in overtime until you confirm done, then completes the run', async () => {
    const packGymBag = waitingForDone(toTask('Pack gym bag', 60));
    const markStepDone = toMarkedDone(packGymBag);
    const actor = startRun([packGymBag], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const waiting = toRoutineRunState(actor.getSnapshot());
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(waiting.phase).toBe('running');
    expect(waiting.isOvertime).toBe(true);
    expect(toRoutineRunState(actor.getSnapshot()).phase).toBe('complete');
    expect(toSentTimes(markStepDone)).toEqual([10 * 60]);
    actor.stop();
  });

  it('ends a step without wait for done when its time runs out, with no overtime', async () => {
    const fillWaterBottle = toTask('Fill water bottle', 60);
    const putOnShoes = toTask('Put on shoes', 60);
    const markStepDone = toMarkedDone(fillWaterBottle);
    const actor = startRun([fillWaterBottle, putOnShoes], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(MINUTE);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Put on shoes');
    expect(state.isOvertime).toBe(false);
    expect(toSentTimes(markStepDone)).toEqual([60]);
    actor.stop();
  });

  it('ends a wait for done step early with Done before its time runs out', async () => {
    const packGymBag = waitingForDone(toTask('Pack gym bag', 5 * 60));
    const putOnShoes = toTask('Put on shoes', 60);
    const markStepDone = toMarkedDone(packGymBag);
    const actor = startRun([packGymBag, putOnShoes], markStepDone);
    await vi.advanceTimersByTimeAsync(0);

    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const state = toRoutineRunState(actor.getSnapshot());

    expect(toSentTimes(markStepDone)).toEqual([3 * 60]);
    expect(state.steps[state.currentIndex]?.taskTitle).toBe('Put on shoes');
    actor.stop();
  });
});

describe('the overtime text', () => {
  it('shows +2:15 at 2 min 15.9 s over, and reads it as 2 minutes 15 seconds over time', () => {
    const over = 2 * MINUTE + 15 * SECOND + 900;

    expect(toOvertimeText(over)).toBe('+2:15');
    expect(toOvertimeLabel(over)).toBe('2 minutes 15 seconds over time');
  });

  it('shows +0:00 at the moment overtime starts, and +1:00:01 after an hour', () => {
    expect(toOvertimeText(0)).toBe('+0:00');
    expect(toOvertimeLabel(0)).toBe('0 seconds over time');
    expect(toOvertimeText(60 * MINUTE + SECOND)).toBe('+1:00:01');
    expect(toOvertimeLabel(60 * MINUTE + SECOND)).toBe('1 hour 1 second over time');
  });
});
