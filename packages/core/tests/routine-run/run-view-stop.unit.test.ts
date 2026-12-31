import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { listRunStopNotes, listUnfinishedSteps } from '../../src/routine-run/routine-run';
import { cleaningTagId } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  toErrand,
  toLimitedView,
} from '../_fixtures/routine-run/view-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a step that needs more time than its view has', () => {
  it('starts with a line about its view, stops after 10 min, and is on the last page', async () => {
    const shower = toStepTask('Shower', [['Shower', 10]]);
    const view = toLimitedView('Kitchen care', { unit: 'minutes', count: 10 });
    const tasks = [toErrand('Run the cleaner', 15), toErrand('Water herbs', 5), shower];
    const stopped = { stepTitle: 'Run the cleaner', playedSeconds: 600, leftSeconds: 300 };

    const day = await startViewRun([view, shower], { tasks });
    const atStart = [readCurrentStep(day), day.message, listUnfinishedSteps(day.state)];
    const notes = listRunStopNotes(day.state, Date.now());
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(atStart).toEqual(['Run the cleaner', null, []]);
    expect(notes).toEqual([
      { blockName: 'Kitchen care', stopText: 'ends in 10 min,', needText: 'this needs 15 min' },
    ]);
    expect(readCurrentStep(day)).toBe('Shower');
    expect(day.message).toMatchObject({ type: 'stepStopped', ...stopped });
    expect(day.readStep('Run the cleaner')).toMatchObject({
      status: 'interrupted',
      elapsedSeconds: 600,
    });

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(readCurrentStep(day)).toBe('complete');
    expect(day.message).toBeNull();
    expect(listUnfinishedSteps(day.state)).toMatchObject([stopped]);
    expect(day.readTask('Water herbs')?.status).toBe('ready');
    day.close();
  });

  it('plays Buy milk of 10 min on two days, and Call bank on the third, with a limit of 5 min', async () => {
    const shower = toStepTask('Shower', [['Shower', 1]]);
    const view = toLimitedView('Errands', { unit: 'minutes', count: 5 });
    const tasks = [toErrand('Buy milk', 10), toErrand('Call bank', 1)];
    const first = await startViewRun([view, shower], { tasks: [...tasks, shower] });
    const firstPlan = readPlan(first);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    const [milk, bank] = first.lists.tasks;
    first.close();

    const second = await startViewRun([view, shower], { tasks: [milk!, bank!, shower] });
    const secondPlan = readPlan(second);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    const [milkDone, bankOpen] = second.lists.tasks;
    second.close();
    const third = await startViewRun([view, shower], { tasks: [milkDone!, bankOpen!, shower] });

    expect([firstPlan, secondPlan]).toEqual([
      ['Buy milk', 'Shower'],
      ['Buy milk', 'Shower'],
    ]);
    expect(milkDone?.status).toBe('done');
    expect(readPlan(third)).toEqual(['Call bank', 'Shower']);
    third.close();
  });

  it('continues in the next place of the view, and is then not on the last page', async () => {
    const view = toLimitedView('Kitchen care', { unit: 'minutes', count: 10 });
    const shower = toStepTask('Shower', [['Shower', 10]]);
    const tasks = [toErrand('Run the cleaner', 15), shower];

    const day = await startViewRun([view, shower, view], { tasks });
    const plan = readPlan(day);
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    const inSecondPlace = readCurrentStep(day);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    expect(plan).toEqual(['Run the cleaner', 'Shower', 'Run the cleaner']);
    expect(inSecondPlace).toBe('Run the cleaner');
    expect(readCurrentStep(day)).toBe('complete');
    expect(listUnfinishedSteps(day.state)).toEqual([]);
    expect(day.readStep('Run the cleaner')?.timeSpentSeconds).toBe(900);
    day.close();
  });

  it('is not on the last page when it plays to its end as its own entry after the view', async () => {
    const cleaner = toErrand('Run the cleaner', 15);
    const view = toLimitedView('Kitchen care', { unit: 'minutes', count: 10 });

    const day = await startViewRun([view, cleaner], { tasks: [cleaner] });
    await vi.advanceTimersByTimeAsync(15 * MINUTE);

    expect(readCurrentStep(day)).toBe('complete');
    expect(listUnfinishedSteps(day.state)).toEqual([]);
    day.close();
  });

  it('ends as done when it needs exactly the time that the view has left', async () => {
    const view = toLimitedView('Kitchen care', { unit: 'minutes', count: 10 });

    const day = await startViewRun([view], { tasks: [toErrand('Run the cleaner', 10)] });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(day.readTask('Run the cleaner')?.status).toBe('done');
    expect(listUnfinishedSteps(day.state)).toEqual([]);
    day.close();
  });

  it('says nothing about the earlier step when you close the message', async () => {
    const shower = toStepTask('Shower', [['Shower', 10]]);
    const view = toLimitedView('Kitchen care', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view, shower], {
      tasks: [toErrand('Run the cleaner', 15), shower],
    });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    await day.send({ type: 'messageClosed' });

    expect(day.message).toBeNull();
    day.close();
  });
});

describe('the time of a view', () => {
  it('goes on in overtime, so a step that waits for done stops after 10 min', async () => {
    const gymBag = toErrand('Pack gym bag', 5);
    const steps = gymBag.steps.map(step => ({ ...step, waitForDone: true }));
    const email = toStepTask('Email', [['Email', 5]]);
    const view = toLimitedView('Errands', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view, email], { tasks: [{ ...gymBag, steps }, email] });

    await vi.advanceTimersByTimeAsync(9 * MINUTE);
    const { isOvertime } = day.state;
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(isOvertime).toBe(true);
    expect(readCurrentStep(day)).toBe('Email');
    expect(day.readStep('Pack gym bag')).toMatchObject({
      status: 'interrupted',
      elapsedSeconds: 600,
    });
    day.close();
  });

  it('does not grow when you add 15 min to the step', async () => {
    const email = toStepTask('Email', [['Email', 5]]);
    const view = toLimitedView('Errands', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view, email], { tasks: [toErrand('Pack gym bag', 5), email] });

    await day.send({ type: 'extended', addedSeconds: 900 });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(readCurrentStep(day)).toBe('Email');
    expect(day.readStep('Pack gym bag')?.elapsedSeconds).toBe(600);
    day.close();
  });

  it('does not count a pause of 20 min', async () => {
    const view = toLimitedView('Errands', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [toErrand('Clean car', 30)] });

    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    await day.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    await day.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    const beforeEnd = readCurrentStep(day);
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(beforeEnd).toBe('Clean car');
    expect(readCurrentStep(day)).toBe('complete');
    expect(day.readStep('Clean car')?.elapsedSeconds).toBe(600);
    day.close();
  });

  it('does not count the 30 min that the app was closed', async () => {
    const view = toLimitedView('Errands', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [toErrand('Clean car', 30)] });
    await vi.advanceTimersByTimeAsync(4 * MINUTE);
    await day.send({ type: 'closed' });
    day.close();
    await vi.advanceTimersByTimeAsync(30 * MINUTE);

    await day.open();
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    const beforeEnd = readCurrentStep(day);
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(beforeEnd).toBe('Clean car');
    expect(readCurrentStep(day)).toBe('complete');
    day.close();
  });

  it('ends without the background step Wash, which runs its 45 min to the end', async () => {
    const laundry = {
      ...toStepTask('Laundry', [
        ['Load washer', 5],
        ['Wash', 45, 'background'],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toLimitedView('Housework', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [laundry, toErrand('Vacuum', 30)] });

    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const afterView = [day.state.phase, day.readStep('Vacuum')?.elapsedSeconds];
    await vi.advanceTimersByTimeAsync(40 * MINUTE);

    expect(afterView).toEqual(['waiting', 300]);
    expect(readCurrentStep(day)).toBe('complete');
    expect(day.readTask('Laundry')?.status).toBe('done');
    day.close();
  });
});
