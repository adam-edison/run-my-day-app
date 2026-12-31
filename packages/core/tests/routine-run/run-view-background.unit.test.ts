import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { cleaningTagId, toView } from '../_fixtures/routine/routine-views';
import { toStepTask, toWashingTask } from '../_fixtures/routine-run/background-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
} from '../_fixtures/routine-run/view-run';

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
    const data = { tasks: [laundry] };
    const day = await startViewRun([view], data);

    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    const beforeDust = day.state.phase;
    await day.change({ tasks: [laundry, dust] });
    await vi.advanceTimersByTimeAsync(9 * MINUTE);
    const duringDust = day.state.phase;
    const playedStep = readCurrentStep(day);
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const afterDust = day.state.phase;
    await vi.advanceTimersByTimeAsync(34 * MINUTE);

    expect([beforeDust, duringDust, afterDust]).toEqual(['waiting', 'running', 'waiting']);
    expect(playedStep).toBe('Dust');
    expect(readCurrentStep(day)).toBe('Load dryer');
    expect(day.readStep('Dust')?.timeSpentSeconds).toBe(600);
    day.close();
  });

  it('still leaves Laundry in the background after the app reloads', async () => {
    const laundry = { ...toWashingTask(), tagIds: [cleaningTagId] };
    const makeBed = toStepTask('Make bed', [['Make bed', 20]]);
    const view = toView('Housework view', { filter: taggedCleaning });
    const housework = toRoutine('Housework', [laundry]);
    const lists = { tasks: [laundry, makeBed], routines: [housework] };
    const day = await startViewRun([makeBed, view], lists);
    await day.startRoutine(housework.id);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    await day.startRoutine(day.lists.routines[0]!.id);
    const beforeReload = readPlan(day);
    await day.send({ type: 'closed' });
    day.close();

    await day.open();

    expect(beforeReload).toEqual(['Make bed']);
    expect(day.now).toBe('Morning routine: Make bed, running');
    expect(readPlan(day)).toEqual(['Make bed']);
    day.close();
  });

  it('lists Load dryer once when Wash ends and a later view also matches Laundry', async () => {
    const laundry = { ...toWashingTask(), tagIds: [cleaningTagId] };
    const makeBed = toStepTask('Make bed', [['Make bed', 50]]);
    const view = toView('Housework view', { filter: taggedCleaning });
    const day = await startViewRun([laundry, makeBed, view], { tasks: [laundry, makeBed] });

    await vi.advanceTimersByTimeAsync(56 * MINUTE);

    expect(readCurrentStep(day)).toBe('Load dryer');
    expect(readPlan(day).filter(title => title === 'Load dryer')).toEqual(['Load dryer']);
    day.close();
  });
});
