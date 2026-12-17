import { describe, expect, it } from 'vitest';

import {
  toDuplicateChoices,
  toInboxTasks,
  toSnoozeChoices,
  toSnoozeUntil,
} from '../../src/inbox-review/inbox-review.helpers';
import type { DayAndTimeVersion } from '../../src/day-and-time/day-and-time.domain';
import { toViewTask } from '../_fixtures/task-view/view-tasks';

describe('Inbox tasks', () => {
  it('lists Inbox tasks, and leaves out a task snoozed until later', () => {
    const tasks = [
      toViewTask({ title: 'Call the dentist', status: 'inbox' }),
      toViewTask({ title: 'Prep slides', status: 'ready' }),
      toViewTask({
        title: 'Renew passport',
        status: 'inbox',
        snoozedUntil: '2026-12-17T14:00:00.000Z',
      }),
      toViewTask({
        title: 'Buy stamps',
        status: 'inbox',
        snoozedUntil: '2026-12-16T14:00:00.000Z',
      }),
    ];

    const inboxTasks = toInboxTasks(tasks, '2026-12-16T15:00:00.000Z');

    expect(inboxTasks.map(task => task.title)).toEqual(['Call the dentist', 'Buy stamps']);
  });

  it('offers every other open task matching the search as the existing task of a duplicate', () => {
    const phoneDentist = toViewTask({ title: 'Phone the dentist', status: 'inbox' });
    const tasks = [
      phoneDentist,
      toViewTask({ title: 'Call the dentist', status: 'ready' }),
      toViewTask({ title: 'Dentist bill', status: 'done' }),
      toViewTask({ title: 'Ask about dentist', status: 'canceled' }),
      toViewTask({ title: 'Prep slides', status: 'started' }),
    ];

    const choices = toDuplicateChoices(tasks, phoneDentist.id, ' DENTIST ');

    expect(choices.map(task => task.title)).toEqual(['Call the dentist']);
  });
});

const newYork: DayAndTimeVersion[] = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    dayStartsAt: '04:00',
    timeZoneMode: 'fixed',
    timeZone: 'America/New_York',
    firstDayOfWeek: 'monday',
  },
];

describe('snooze times', () => {
  it('offers later today on the next whole hour 3 hours ahead, tomorrow at 09:00, and next week at 09:00', () => {
    const choices = toSnoozeChoices({
      dayAndTimeHistory: newYork,
      deviceTimeZone: 'Europe/London',
      now: '2026-12-16T15:20:00.000Z',
    });

    expect(choices).toEqual([
      { name: 'laterToday', until: '2026-12-16T19:00:00Z', date: '2026-12-16', time: '14:00' },
      { name: 'tomorrow', until: '2026-12-17T14:00:00Z', date: '2026-12-17', time: '09:00' },
      { name: 'nextWeek', until: '2026-12-23T14:00:00Z', date: '2026-12-23', time: '09:00' },
    ]);
  });

  it('leaves out later today when 3 hours ahead falls on tomorrow', () => {
    const choices = toSnoozeChoices({
      dayAndTimeHistory: newYork,
      deviceTimeZone: 'Europe/London',
      now: '2026-12-17T03:30:00.000Z',
    });

    expect(choices.map(choice => choice.name)).toEqual(['tomorrow', 'nextWeek']);
  });

  it('snoozes until a chosen date and time, or 09:00 on a date without a time', () => {
    const moment = {
      dayAndTimeHistory: newYork,
      deviceTimeZone: 'Europe/London',
      now: '2026-12-16T15:00:00.000Z',
    };

    const withTime = toSnoozeUntil({ date: '2026-12-20', time: '18:30' }, moment);
    const withoutTime = toSnoozeUntil({ date: '2026-12-20', time: null }, moment);

    expect(withTime).toBe('2026-12-20T23:30:00Z');
    expect(withoutTime).toBe('2026-12-20T14:00:00Z');
  });
});
