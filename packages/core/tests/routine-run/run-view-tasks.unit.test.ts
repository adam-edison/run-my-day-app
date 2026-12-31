import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Task } from '../../src/task/task';
import { cleaningTagId, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
  toErrandDueOn,
} from '../_fixtures/routine-run/view-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the tasks of a view that a run plays', () => {
  it('plays the overdue Pay rent, the due Call bank, and Read without a due date, but not Renew card of tomorrow', async () => {
    const tasks = [
      toErrandDueOn('Pay rent', '2026-12-10'),
      toErrandDueOn('Call bank', '2026-12-14'),
      toErrandDueOn('Renew card', '2026-12-15'),
      toErrand('Read'),
    ];
    const view = toView('Errands view', { filter: taggedCleaning });

    const day = await startViewRun([view], { tasks });

    expect(readPlan(day)).toEqual(['Call bank', 'Pay rent', 'Read']);
    day.close();
  });

  it('plays only the Ready task of a view that matches a Done, a Canceled, and an Archived task', async () => {
    const tasks: Task[] = [
      { ...toErrand('Dust'), status: 'done' },
      { ...toErrand('Mop'), status: 'canceled' },
      { ...toErrand('Vacuum'), status: 'archived' },
      { ...toErrand('Wash windows'), status: 'ready' },
    ];
    const view = toView('Cleaning view', { filter: taggedCleaning });

    const day = await startViewRun([view], { tasks });

    expect(readPlan(day)).toEqual(['Wash windows']);
    day.close();
  });

  it('plays the tasks in the manual order of the view', async () => {
    const dust = toErrand('Dust');
    const mop = toErrand('Mop');
    const vacuum = toErrand('Vacuum');
    const view = toView('Cleaning view', {
      filter: taggedCleaning,
      sorts: [{ property: 'manual', direction: 'ascending' }],
      manualOrder: [vacuum.id, dust.id, mop.id],
    });

    const day = await startViewRun([view], { tasks: [dust, mop, vacuum] });

    expect(readPlan(day)).toEqual(['Vacuum', 'Dust', 'Mop']);
    day.close();
  });

  it('starts Report at Write when its step Collect is already done', async () => {
    const steps = toStepTask('Report', [
      ['Collect', 5],
      ['Write', 5],
    ]);
    const report: Task = {
      ...steps,
      tagIds: [cleaningTagId],
      steps: steps.steps.map((step, index) => (index === 0 ? { ...step, status: 'done' } : step)),
    };
    const view = toView('Work view', { filter: taggedCleaning });

    const day = await startViewRun([view], { tasks: [report] });

    expect(readCurrentStep(day)).toBe('Write');
    day.close();
  });

  it('plays Dust once when two views in the routine match it', async () => {
    const dust = toErrand('Dust');
    const first = toView('First view', { filter: taggedCleaning });
    const second = toView('Second view', { filter: taggedCleaning });

    const day = await startViewRun([first, second], { tasks: [dust] });
    await day.send({ type: 'doneConfirmed' });

    expect(readCurrentStep(day)).toBe('complete');
    day.close();
  });
});
