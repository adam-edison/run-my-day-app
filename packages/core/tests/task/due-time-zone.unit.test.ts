import { describe, expect, it } from 'vitest';

import { applyTaskCompletion } from '../../src/sync/task-device-changes.helpers';
import { withPostponeChange } from '../../src/sync/task-postpone.helpers';
import { toDueStatus } from '../../src/task/due-status.helpers';
import { toDueHere } from '../../src/task/due-zone.helpers';
import { toNextDate } from '../../src/task/next-date.helpers';
import { toCurrentTask } from '../../src/task/optional-due.helpers';
import { toPostponeCount } from '../../src/task/postpone.helpers';
import { dueDraftSchema, dueSchema } from '../../src/task/task.domain';
import { toCleanKitchen } from '../_fixtures/task/task-completion';
import { toZoneMoment } from '../_fixtures/task/zone-moment';

const newYork = 'America/New_York';
const london = 'Europe/London';
const tokyo = 'Asia/Tokyo';

describe('due time with a time zone', () => {
  it('keeps "Call the bank" at 9:00 and shows "Call the New York office" at 14:00 in London', () => {
    const inLondon = toZoneMoment(london, '2026-12-21T12:00:00.000Z');
    const callBank = { date: '2026-12-22', time: '09:00', isOptional: false };
    const callOffice = { ...callBank, timeZone: newYork };

    expect(toDueHere(callBank, inLondon)).toEqual({
      date: '2026-12-22',
      time: '09:00',
      isOptional: false,
    });
    expect(toDueHere(callOffice, inLondon)).toEqual({
      date: '2026-12-22',
      time: '14:00',
      isOptional: false,
    });
  });

  it('shows "Call the New York office" at 15:00 in London after its time changes to 10:00', () => {
    const inLondon = toZoneMoment(london, '2026-12-21T12:00:00.000Z');
    const due = { date: '2026-12-22', time: '10:00', timeZone: newYork, isOptional: false };

    expect(toDueHere(due, inLondon).time).toBe('15:00');
  });

  it('keeps "File tax form" due until 04:00 April 16 London time, because a date has no time zone', () => {
    const due = { date: '2027-04-15', time: null, isOptional: false };
    const before = toZoneMoment(london, '2027-04-16T02:59:00.000Z');
    const after = toZoneMoment(london, '2027-04-16T03:00:00.000Z');

    expect(toDueStatus({ due, ...before })).toBe('dueToday');
    expect(toDueStatus({ due, ...after })).toBe('overdue');
  });

  it('makes "Call Tokyo office" due today on Tuesday in New York, and overdue after 11:00', () => {
    const due = { date: '2026-12-23', time: '01:00', timeZone: tokyo, isOptional: false };

    expect(toDueHere(due, toZoneMoment(newYork, '2026-12-22T14:00:00.000Z'))).toEqual({
      date: '2026-12-22',
      time: '11:00',
      isOptional: false,
    });
    expect(toDueStatus({ due, ...toZoneMoment(newYork, '2026-12-21T14:00:00.000Z') })).toBe(
      'dueLater'
    );
    expect(toDueStatus({ due, ...toZoneMoment(newYork, '2026-12-22T14:00:00.000Z') })).toBe(
      'dueToday'
    );
    expect(toDueStatus({ due, ...toZoneMoment(newYork, '2026-12-22T16:01:00.000Z') })).toBe(
      'overdue'
    );
  });

  it('refuses a time zone without a due time, and a time zone that is not a primary identifier', () => {
    const date = { date: '2026-12-22', isOptional: false };

    expect(dueSchema.safeParse({ ...date, time: null, timeZone: tokyo }).success).toBe(false);
    expect(dueSchema.safeParse({ ...date, time: '09:00', timeZone: 'Japan' }).success).toBe(false);
    expect(dueSchema.safeParse({ ...date, time: '09:00', timeZone: tokyo }).success).toBe(true);
  });

  it('removes the time zone when the due time is removed', () => {
    const due = dueDraftSchema.parse({
      date: '2026-12-22',
      time: '',
      timeZone: tokyo,
      isOptional: false,
    });

    expect(due).toEqual({ date: '2026-12-22', time: null, isOptional: false });
    expect(due).not.toHaveProperty('timeZone');
  });
});

describe('repeats of a due time with a time zone', () => {
  it('keeps "Standup call" at 9:00 in New York, which is 14:00 in London and 13:00 from March 14 to 27', () => {
    const task = toCleanKitchen({
      title: 'Standup call',
      due: { date: '2027-03-12', time: '09:00', timeZone: newYork, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    const dueTexts = [];
    let current = task;

    for (let day = 12; day <= 28; day += 1) {
      const moment = toZoneMoment(london, `2027-03-${day}T16:00:00.000Z`);
      const shown = current.due === null ? null : toDueHere(current.due, moment);
      dueTexts.push(`${shown?.date} ${shown?.time}`);
      const result = applyTaskCompletion(current, { id: task.id }, moment);
      current = result.type === 'changed' ? result.task : current;
    }

    expect(dueTexts.slice(0, 3)).toEqual([
      '2027-03-12 14:00',
      '2027-03-13 14:00',
      '2027-03-14 13:00',
    ]);
    expect(dueTexts.slice(-2)).toEqual(['2027-03-27 13:00', '2027-03-28 14:00']);
    expect(current.due).toEqual({
      date: '2027-03-29',
      time: '09:00',
      timeZone: newYork,
      isOptional: false,
    });
  });

  it('makes "Water the plants of the Tokyo office" due 7 days after your Tuesday in New York', () => {
    const task = toCleanKitchen({
      title: 'Water the plants of the Tokyo office',
      due: { date: '2026-12-23', time: '01:00', timeZone: tokyo, isOptional: false },
      repeat: { type: 'completionDate', unit: 'days', interval: 7, ends: { type: 'never' } },
    });
    const moment = toZoneMoment(newYork, '2026-12-22T17:00:00.000Z');

    const result = applyTaskCompletion(task, { id: task.id }, moment);

    expect(result).toMatchObject({
      type: 'changed',
      task: { due: { date: '2026-12-30', time: '01:00', timeZone: tokyo } },
    });
  });

  it('moves a late daily task with "Keep just one" to the first due date after your day', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-20', time: '01:00', timeZone: tokyo, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'stayOverdue',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    const moment = toZoneMoment(newYork, '2026-12-22T17:00:00.000Z');

    expect(toNextDate(task, moment)).toEqual({ type: 'found', dueDate: '2026-12-24' });
  });

  it('moves a missed "Move it to the next day" task to today, at the same time in its time zone', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-21', time: '01:00', timeZone: tokyo, isOptional: true },
    });
    const moment = toZoneMoment(newYork, '2026-12-22T17:00:00.000Z');

    expect(toCurrentTask(task, moment).due).toEqual({
      date: '2026-12-23',
      time: '01:00',
      timeZone: tokyo,
      isOptional: true,
    });
  });
});

describe('postpones of a due time with a time zone', () => {
  it('counts a move from your today to your tomorrow, and not a move within your later days', () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-23', time: '01:00', timeZone: tokyo, isOptional: false },
    });
    const due = { date: '2026-12-24', time: '01:00', timeZone: tokyo, isOptional: false };
    const request = { id: task.id, due, editEventId: null };

    const onDueDay = withPostponeChange(
      task,
      request,
      toZoneMoment(newYork, '2026-12-22T14:00:00.000Z')
    );
    const dayBefore = withPostponeChange(
      task,
      request,
      toZoneMoment(newYork, '2026-12-21T14:00:00.000Z')
    );

    expect(onDueDay.postponeChange).toBe(1);
    expect(dayBefore.postponeChange).toBeUndefined();
  });

  it('counts a move by a time zone change on the same date, and once when another device made it', () => {
    const before = toCleanKitchen({
      due: { date: '2026-12-22', time: '20:00', timeZone: tokyo, isOptional: false },
      postponeCount: 1,
    });
    const due = { date: '2026-12-22', time: '20:00', isOptional: false };

    expect(toPostponeCount(before, { due, change: 1 })).toBe(2);
    expect(toPostponeCount({ ...before, due }, { due, change: 1 })).toBe(1);
  });
});
