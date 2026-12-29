import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { cleaningTagId, toRoutineWithViews, toView } from '../_fixtures/routine/routine-views';
import {
  openRunAt,
  playUntil,
  readCurrent,
  startRoutine,
  toStepTask,
  toWashingTask,
} from '../_fixtures/routine-run/background-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';
import {
  changeTasks,
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
  type ViewRunData,
} from '../_fixtures/routine-run/view-run';
import { toNewYorkContext } from '../_fixtures/task-view/view-tasks';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a view in a run with a background step', () => {
  it('plays all 10 minutes of Dust when it joins while the run waits for Wash', async () => {
    const laundry = { ...toWashingTask(), tagIds: [cleaningTagId] };
    const dust = toErrand('Dust', 10);
    const view = toView('Housework view', { filter: taggedCleaning });
    const data: ViewRunData = { tasks: [laundry] };
    const { actor, markStepDone } = await startViewRun([view], data);

    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    const beforeDust = toRoutineRunState(actor.getSnapshot()).phase;
    await changeTasks(actor, data, [laundry, dust]);
    await vi.advanceTimersByTimeAsync(9 * MINUTE);
    const { phase: duringDust, steps, currentIndex } = toRoutineRunState(actor.getSnapshot());
    const playedStep = steps[currentIndex]?.stepTitle;
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const afterDust = toRoutineRunState(actor.getSnapshot()).phase;
    const dustSaves = markStepDone.mock.calls.filter(([{ id }]) => id === dust.id);
    await vi.advanceTimersByTimeAsync(34 * MINUTE);

    expect([beforeDust, duringDust, afterDust]).toEqual(['waiting', 'running', 'waiting']);
    expect(playedStep).toBe('Dust');
    expect(readCurrentStep(actor)).toBe('Load dryer');
    expect(dustSaves.map(([{ timeSpentSeconds }]) => timeSpentSeconds)).toEqual([600]);
    actor.stop();
  });

  it('still leaves Laundry in the background after the app reloads', async () => {
    const laundry = { ...toWashingTask(), tagIds: [cleaningTagId] };
    const makeBed = toStepTask('Make bed', [['Make bed', 20]]);
    const view = toView('Housework view', { filter: taggedCleaning });
    const context = toNewYorkContext('2026-12-16T10:00:00.000Z');
    const contents = { tasks: [laundry, makeBed], context };
    const morning = toRoutineWithViews('Morning tasks', [makeBed, view], contents);
    const routines = { Housework: [laundry], Morning: [morning] };
    const runStore = toRunStore();
    const { actor } = await openRunAt('10:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('10:10');
    await startRoutine(actor, 'Morning');
    const planAtStart = readPlan(actor);
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened } = await openRunAt('10:12', routines, runStore);

    expect(planAtStart).toEqual(['Make bed']);
    expect(readCurrent(reopened)).toBe('Morning: Make bed, running');
    expect(readPlan(reopened)).toEqual(['Make bed']);
    reopened.stop();
  });

  it('lists Load dryer once when Wash ends and a later view also matches Laundry', async () => {
    const laundry = { ...toWashingTask(), tagIds: [cleaningTagId] };
    const makeBed = toStepTask('Make bed', [['Make bed', 50]]);
    const view = toView('Housework view', { filter: taggedCleaning });
    const { actor } = await startViewRun([laundry, makeBed, view], { tasks: [laundry, makeBed] });

    await vi.advanceTimersByTimeAsync(56 * MINUTE);

    expect(readCurrentStep(actor)).toBe('Load dryer');
    expect(readPlan(actor).filter(title => title === 'Load dryer')).toEqual(['Load dryer']);
    actor.stop();
  });
});
