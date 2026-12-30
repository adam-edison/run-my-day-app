import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleaningTagId } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { readMessage, readUnplayed, toKitchenCare } from '../_fixtures/routine-run/too-long-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  toErrand,
} from '../_fixtures/routine-run/view-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a step that is longer than the limit of its view, in a run', () => {
  it('is named when Shower starts, and again on the last page', async () => {
    const shower = toStepTask('Shower', [['Shower', 10]]);
    const view = toKitchenCare(10);
    const tasks = [toErrand('Run the cleaner', 15), toErrand('Water herbs', 5), shower];

    const { actor } = await startViewRun([view, shower], { tasks });
    const atStart = [readCurrentStep(actor), readMessage(actor), readUnplayed(actor)];
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    expect(atStart).toEqual(['Water herbs', null, []]);
    expect(readCurrentStep(actor)).toBe('Shower');
    expect(readMessage(actor)).toMatchObject({
      type: 'stepsTooLong',
      steps: [{ stepTitle: 'Run the cleaner', estimateSeconds: 900, limitSeconds: 600 }],
    });

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(readCurrentStep(actor)).toBe('complete');
    expect(readUnplayed(actor)).toEqual(['Run the cleaner']);
    actor.stop();
  });

  it('is passed over inside Clean dishwasher, which plays its other steps and stays open', async () => {
    const dishwasher = {
      ...toStepTask('Clean dishwasher', [
        ['Empty filter', 5],
        ['Run the cleaner', 15],
        ['Wipe door', 3],
      ]),
      tagIds: [cleaningTagId],
    };

    const { actor, markStepDone } = await startViewRun([toKitchenCare(10)], {
      tasks: [dishwasher, toErrand('Water herbs', 5)],
    });
    const plan = readPlan(actor);
    await vi.advanceTimersByTimeAsync(8 * MINUTE);

    expect(plan).toEqual(['Empty filter', 'Wipe door']);
    const ends = markStepDone.mock.calls.map(([request]) => request.run?.isLastOfTask);
    expect(ends).toEqual([false, false]);
    expect(readUnplayed(actor)).toEqual(['Run the cleaner']);
    actor.stop();
  });

  it('is named at the start when the view plays nothing, until the step after Shower starts', async () => {
    const shower = toStepTask('Shower', [['Shower', 10]]);
    const dress = toStepTask('Get dressed', [['Get dressed', 5]]);
    const tasks = [toErrand('Run the cleaner', 15), toErrand('Mop', 20), shower, dress];

    const { actor } = await startViewRun([toKitchenCare(10), shower, dress], { tasks });
    const atStart = readMessage(actor);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(atStart).toMatchObject({
      steps: [{ stepTitle: 'Mop' }, { stepTitle: 'Run the cleaner' }],
    });
    expect(readCurrentStep(actor)).toBe('Get dressed');
    expect(readMessage(actor)).toBeNull();
    actor.stop();
  });

  it('is listed once when the view is in the routine twice', async () => {
    const view = toKitchenCare(10);
    const shower = toStepTask('Shower', [['Shower', 10]]);

    const { actor } = await startViewRun([view, shower, view], {
      tasks: [toErrand('Run the cleaner', 15), shower],
    });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(readCurrentStep(actor)).toBe('complete');
    expect(readUnplayed(actor)).toEqual(['Run the cleaner']);
    actor.stop();
  });

  it('is not listed when it plays as its own entry after the view', async () => {
    const cleaner = toErrand('Run the cleaner', 15);

    const { actor } = await startViewRun([toKitchenCare(10), cleaner], { tasks: [cleaner] });
    const atStart = readCurrentStep(actor);
    await vi.advanceTimersByTimeAsync(15 * MINUTE);

    expect(atStart).toBe('Run the cleaner');
    expect(readCurrentStep(actor)).toBe('complete');
    expect(readUnplayed(actor)).toEqual([]);
    actor.stop();
  });

  it('is not listed when you stop the run before the view is over', async () => {
    const { actor } = await startViewRun([toKitchenCare(10)], {
      tasks: [toErrand('Run the cleaner', 15), toErrand('Water herbs', 5)],
    });

    actor.send({ type: 'stopConfirmed' });

    expect(readUnplayed(actor)).toEqual([]);
    actor.stop();
  });
});
