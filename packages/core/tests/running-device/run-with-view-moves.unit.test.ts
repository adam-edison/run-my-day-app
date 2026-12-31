import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { savedRunSchema } from '../../src/routine-run/saved-run.domain';
import { CalendarDay } from '../_fixtures/block-run/calendar-day';
import { toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
} from '../_fixtures/routine-run/view-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run with a task view that moves to another device', () => {
  it('goes on at Buy milk on the laptop, with the limit of 2 tasks and without the task that the phone played', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const milk = toErrand('Buy milk');
    const bank = toErrand('Call bank');
    const letter = toErrand('Post letter');
    const shower = toStepTask('Shower', [['Shower', 10]]);
    const view = toView('Errands view', {
      filter: taggedCleaning,
      limit: { unit: 'tasks', count: 2 },
    });
    const tasks = [makeBed, milk, bank, letter, shower];
    const phone = await startViewRun([makeBed, view, shower], { tasks });
    await phone.send({ type: 'doneConfirmed' });
    const onPhone = readPlan(phone);
    phone.close();
    const [sent] = phone.runStore.saveRun.mock.calls.slice(-1).map(([run]) => run);
    const text = JSON.stringify(sent);
    const received = savedRunSchema.parse(JSON.parse(text));
    const laptop = new CalendarDay(phone.lists);
    await laptop.runStore.saveRun(received);

    await laptop.open();

    expect(received).toEqual(JSON.parse(text));
    expect(onPhone).toEqual(['Make bed', 'Buy milk', 'Call bank', 'Shower']);
    expect(readPlan(laptop)).toEqual(['Make bed', 'Buy milk', 'Call bank', 'Shower']);
    expect(readCurrentStep(laptop)).toBe('Buy milk');
    laptop.close();
  });
});
