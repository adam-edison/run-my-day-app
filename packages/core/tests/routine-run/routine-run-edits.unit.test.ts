import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type RoutineRunApis, toRoutineRunState } from '../../src/routine-run/routine-run';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { completeAt, startRunOf } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T13:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a routine edited during its run', () => {
  it('keeps Shower and Vitamins in the run when Stretch is added at 08:02, and plays only Stretch in the next run after Shower and Vitamins are done', async () => {
    const shower = toTask('Shower', 5 * 60);
    const vitamins = toTask('Vitamins', 60);
    const stretch = toTask('Stretch', 3 * 60);
    const morning = toRoutine('Morning', [shower, vitamins]);
    const finishedAt = '2026-12-16T13:10:00.000Z';
    const doneShower = completeAt(shower, finishedAt);
    const doneVitamins = completeAt(vitamins, finishedAt);
    const editedEntries = toRoutine('Morning', [doneShower, doneVitamins, stretch]).entries;
    const edited = { ...morning, entries: editedEntries };
    const markStepDone = vi.fn<RoutineRunApis['taskApi']['markStepDone']>();
    markStepDone.mockResolvedValueOnce({ type: 'markedDone', task: doneShower });
    markStepDone.mockResolvedValueOnce({ type: 'markedDone', task: doneVitamins });
    const getRoutine = vi.fn<RoutineRunApis['routineApi']['getRoutine']>();
    getRoutine.mockResolvedValueOnce({ type: 'loaded', routine: morning });
    const firstRun = startRunOf(morning, { getRoutine, markStepDone });
    await vi.advanceTimersByTimeAsync(0);

    getRoutine.mockResolvedValue({ type: 'loaded', routine: edited });
    await vi.advanceTimersByTimeAsync(2 * 60 * 1000);
    firstRun.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const duringFirstRun = toRoutineRunState(firstRun.getSnapshot());
    firstRun.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const firstRunEnd = toRoutineRunState(firstRun.getSnapshot());
    firstRun.stop();
    const secondRun = startRunOf(morning, { getRoutine, markStepDone });
    await vi.advanceTimersByTimeAsync(0);
    const secondRunStart = toRoutineRunState(secondRun.getSnapshot());
    secondRun.stop();

    expect(duringFirstRun.steps.map(step => step.taskTitle)).toEqual(['Shower', 'Vitamins']);
    expect(duringFirstRun.steps[duringFirstRun.currentIndex]?.taskTitle).toBe('Vitamins');
    expect(firstRunEnd.phase).toBe('complete');
    expect(secondRunStart.steps.map(step => step.taskTitle)).toEqual(['Stretch']);
  });
});
