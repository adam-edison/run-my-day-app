import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { cleaningTagId, toRoutineWithViews, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { toRunLines } from '../_fixtures/routine-run/logged-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
  toWeeklyTask,
} from '../_fixtures/routine-run/view-run';
import { toNewYorkContext } from '../_fixtures/task-view/view-tasks';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run of a routine with a task view', () => {
  it.each([
    ['Monday', '2026-12-14T12:00:00.000Z', ['Make bed', 'Vacuum', 'Shower']],
    ['Tuesday', '2026-12-15T12:00:00.000Z', ['Make bed', 'Dust', 'Shower']],
    ['Thursday', '2026-12-17T12:00:00.000Z', ['Make bed', 'Shower']],
  ])('plays the tasks of Cleaning view that can run on %s', async (_day, now, titles) => {
    vi.setSystemTime(new Date(now));
    const vacuumDate = now < '2026-12-15' ? '2026-12-14' : '2026-12-21';
    const vacuum = toWeeklyTask('Vacuum', 'monday', vacuumDate);
    const dustDate = now < '2026-12-16' ? '2026-12-15' : '2026-12-22';
    const dust = toWeeklyTask('Dust', 'tuesday', dustDate);
    const mopDate = now < '2026-12-17' ? '2026-12-16' : '2026-12-23';
    const mop = toWeeklyTask('Mop', 'wednesday', mopDate);
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const shower = toStepTask('Shower', [['Shower', 10]]);
    const cleaning = toView('Cleaning view', { filter: taggedCleaning });
    const data = { tasks: [makeBed, shower, vacuum, dust, mop] };

    const { actor } = await startViewRun([makeBed, cleaning, shower], data);

    expect(readPlan(actor)).toEqual(titles);
    actor.stop();
  });

  it('completes the run at once when its only entry is a view with no task that can run', async () => {
    const cleaning = toView('Cleaning view', { filter: taggedCleaning });

    const { actor } = await startViewRun([cleaning], { tasks: [] });

    expect(readCurrentStep(actor)).toBe('complete');
    actor.stop();
  });

  it('plays a view inside an included routine, and records the run of that routine', async () => {
    const dust = toErrand('Dust');
    const cleaning = toView('Cleaning view', { filter: taggedCleaning });
    const context = toNewYorkContext('2026-12-14T12:00:00.000Z');
    const inner = toRoutineWithViews('Housework', [cleaning], { tasks: [dust], context });
    const shower = toStepTask('Shower', [['Shower', 5]]);

    const { actor, runLogApi } = await startViewRun([inner, shower], { tasks: [dust, shower] });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(toRunLines(runLogApi)).toEqual([
      '12:00 Morning routine started',
      '12:00 Housework started',
      '12:05 Housework complete',
      '12:10 Morning routine complete',
    ]);
    actor.stop();
  });

  it('leaves out Wipe counters in Kitchen view after you do it earlier in the run', async () => {
    const wipe = toErrand('Wipe counters');
    const load = toErrand('Load dishwasher');
    const kitchen = toView('Kitchen view', { filter: taggedCleaning });

    const { actor } = await startViewRun([wipe, kitchen], { tasks: [wipe, load] });
    actor.send({ type: 'doneConfirmed' });

    expect(readCurrentStep(actor)).toBe('Load dishwasher');
    actor.send({ type: 'doneConfirmed' });
    expect(readCurrentStep(actor)).toBe('complete');
    actor.stop();
  });

  it('plays only Load dishwasher in Kitchen view after you skip Wipe counters, which stays due', async () => {
    const wipe = toErrand('Wipe counters');
    const load = toErrand('Load dishwasher');
    const kitchen = toView('Kitchen view', { filter: taggedCleaning });

    const { actor, markStepDone } = await startViewRun([wipe, kitchen], { tasks: [wipe, load] });
    actor.send({ type: 'taskSkipped' });
    const afterSkip = readCurrentStep(actor);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(afterSkip).toBe('Load dishwasher');
    expect(readCurrentStep(actor)).toBe('complete');
    expect(markStepDone.mock.calls.map(([request]) => request.id)).toEqual([load.id]);
    actor.stop();
  });

  it('plays the rest of a view task after you skip one of its steps', async () => {
    const report = {
      ...toStepTask('Report', [
        ['Collect', 5],
        ['Write', 5],
        ['Send', 5],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toView('Work view', { filter: taggedCleaning });

    const { actor } = await startViewRun([view], { tasks: [report] });
    actor.send({ type: 'stepSkipped' });

    expect(readCurrentStep(actor)).toBe('Write');
    expect(readPlan(actor)).toEqual(['Collect', 'Write', 'Send']);
    actor.stop();
  });
});

describe('a view beside a plain routine', () => {
  it('plays an included routine without a view between two views', async () => {
    const milk = toErrand('Buy milk');
    const plants = toStepTask('Water plants', [['Water plants', 5]]);
    const garden = toRoutine('Garden routine', [plants]);
    const view = toView('Errands view', { filter: taggedCleaning });

    const { actor } = await startViewRun([view, garden, view], { tasks: [milk, plants] });

    expect(readPlan(actor)).toEqual(['Buy milk', 'Water plants']);
    actor.stop();
  });
});
