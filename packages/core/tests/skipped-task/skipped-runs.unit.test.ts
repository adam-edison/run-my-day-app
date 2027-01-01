import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  endByHand,
  openRunAt,
  playUntil,
  startRoutine,
  toLaundry,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';
import { startViewRun, toErrand, toLimitedView } from '../_fixtures/routine-run/view-run';
import { readSkippedList, readSkippedOfDay } from '../_fixtures/skipped-task/skipped-list';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the tasks in the built-in Skipped view', () => {
  it('are "Water plants" and "Clean the coffee machine" until you complete the one and play the other', async () => {
    const plants = toTask('Water plants', 300);
    const machine = toErrand('Clean the coffee machine', 15);
    const view = toLimitedView('Errands', { unit: 'minutes', count: 10 });
    const day = await startViewRun([plants, view], { tasks: [plants, machine] });

    await day.send({ type: 'stepSkipped' });
    const afterSkip = await readSkippedOfDay(day);
    await day.playUntil('07:10');
    const afterTimeUp = await readSkippedOfDay(day);
    await day.playUntil('09:00');
    const lastCompletedAt = '2026-12-28T09:00:00.000Z';
    await day.replaceTask({ ...plants, status: 'done', lastCompletedAt });
    const afterCompletion = await readSkippedOfDay(day);
    vi.setSystemTime('2026-12-29T07:00:00.000Z');
    const source = { type: 'task', id: machine.id } as const;
    await day.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
    const onTuesday = await readSkippedOfDay(day);

    expect(afterSkip).toEqual(['Water plants: Skipped by you']);
    expect(afterTimeUp).toEqual([
      "Clean the coffee machine: The view's time was up",
      'Water plants: Skipped by you',
    ]);
    expect(afterCompletion).toEqual(["Clean the coffee machine: The view's time was up"]);
    expect(onTuesday).toEqual([]);
    day.close();
  });

  it('are only the task on which the block ended, and not the task that the run never reached', async () => {
    const tasks = [toTask('Shower', 1620), toTask('Pack gym bag', 300), toTask('Vitamins', 300)];
    const routine = toRoutine('Morning routine', tasks);
    const day = new CalendarDay({
      tasks,
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');

    await day.playUntil('07:31');

    expect(await readSkippedOfDay(day)).toEqual(['Pack gym bag: The block ended']);
    day.close();
  });

  it('leave out the task that plays when you stop the run yourself', async () => {
    const tasks = [toTask('Shower', 600), toTask('Dress', 600)];
    const day = await startViewRun(tasks, { tasks });
    await day.send({ type: 'stepSkipped' });
    await vi.advanceTimersByTimeAsync(MINUTE);

    await day.send({ type: 'stopConfirmed' });

    expect(await readSkippedOfDay(day)).toEqual(['Shower: Skipped by you']);
    day.close();
  });

  it('hold a task while you finish its other steps, until it plays in a new run', async () => {
    const kitchen = toStepTask('Clean kitchen', [
      ['Dishes', 10],
      ['Counters', 5],
    ]);
    const day = await startViewRun([kitchen], { tasks: [kitchen] });
    await day.send({ type: 'stepSkipped' });

    await vi.advanceTimersByTimeAsync(6 * MINUTE);
    const afterRun = await readSkippedOfDay(day);
    const source = { type: 'task', id: kitchen.id } as const;
    await day.send({ type: 'runRequested', source, runId: crypto.randomUUID() });
    const inNewRun = await readSkippedOfDay(day);

    expect(day.ends).toHaveLength(1);
    expect(afterRun).toEqual(['Clean kitchen: Skipped by you']);
    expect(inNewRun).toEqual([]);
    day.close();
  });

  it('hold a task when you skip one loop of its step and finish the other loop', async () => {
    const pushUps = toTask('Push-ups', 60);
    const looped = { ...pushUps, steps: pushUps.steps.map(step => ({ ...step, loopCount: 2 })) };
    const day = await startViewRun([looped], { tasks: [looped] });
    await day.send({ type: 'stepSkipped' });

    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(day.ends).toHaveLength(1);
    expect(await readSkippedOfDay(day)).toEqual(['Push-ups: Skipped by you']);
    day.close();
  });

  it('give a task with two unfinished steps only the newest reason', async () => {
    const errand = toErrand('Clean the coffee machine', 2);
    const [step] = errand.steps;
    const machine = {
      ...errand,
      steps: [step!, { ...step!, id: 'descale', title: 'Descale', estimateSeconds: 900 }],
    };
    const view = toLimitedView('Errands', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [machine] });
    await vi.advanceTimersByTimeAsync(MINUTE);
    await day.send({ type: 'stepSkipped' });
    const afterSkip = await readSkippedOfDay(day);

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(afterSkip).toEqual(['Clean the coffee machine: Skipped by you']);
    expect(await readSkippedOfDay(day)).toEqual([
      "Clean the coffee machine: The view's time was up",
    ]);
    day.close();
  });

  it('hold "Laundry" when you skip "Wash" while it runs in the background', async () => {
    const laundry = toLaundry();
    const runStore = toRunStore();
    const routines = { Housework: [laundry, toStepTask('Vacuum', [['Vacuum', 40]])] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');

    endByHand(actor, 'backgroundSkipped');
    await vi.advanceTimersByTimeAsync(0);

    expect(await readSkippedList({ tasks: [laundry], ends: [], runStore })).toEqual([
      'Laundry: Skipped by you',
    ]);
    actor.stop();
  });
});
