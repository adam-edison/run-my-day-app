import { describe, expect, it } from 'vitest';

import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('"Water plants", every 7 days, due Monday the 1st', () => {
  it('moves to Monday the 8th when finished on time by due date', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'dueDate' },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th, 4 days later, when finished late on Thursday the 4th by due date', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'dueDate' },
      dueDate: '2026-06-01',
      today: '2026-06-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th, 9 days later, when finished early on Saturday the 30th by due date', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'dueDate' },
      dueDate: '2026-06-01',
      today: '2026-05-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th when finished on time by completion date', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'completionDate' },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Thursday the 11th, 7 days later, when finished late on Thursday the 4th by completion date', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'completionDate' },
      dueDate: '2026-06-01',
      today: '2026-06-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-11');
  });

  it('moves to Saturday the 6th, 7 days later, when finished early on Saturday the 30th by completion date', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'daily', interval: 7 }, basis: 'completionDate' },
      dueDate: '2026-06-01',
      today: '2026-05-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-06');
  });
});

describe('next due date of a repeat rule', () => {
  it('moves weekly on Monday, Wednesday, and Friday from Monday to Wednesday', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        basis: 'dueDate',
      },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-03');
  });

  it('moves a weekly repeat with no chosen day to the same weekday a week later', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'weekly', interval: 1, days: [] }, basis: 'dueDate' },
      dueDate: '2026-06-02',
      today: '2026-06-02',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-09');
  });

  it('moves every weekday from Friday to Monday', () => {
    const next = toNextDueDate({
      repeat: {
        rule: {
          frequency: 'weekly',
          interval: 1,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        },
        basis: 'dueDate',
      },
      dueDate: '2026-06-05',
      today: '2026-06-05',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves every 2 weeks on Monday and Friday from Friday to the Monday 10 days later', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 2, days: ['monday', 'friday'] },
        basis: 'dueDate',
      },
      dueDate: '2026-06-05',
      today: '2026-06-05',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-15');
  });

  it('moves the 2nd Tuesday of each month from June 9 to July 14', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'monthly', interval: 1, on: { position: 2, day: 'tuesday' } },
        basis: 'dueDate',
      },
      dueDate: '2026-06-09',
      today: '2026-06-09',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-07-14');
  });

  it('moves the last business day of each month from Friday, July 31 to Monday, August 31', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'weekday' } },
        basis: 'dueDate',
      },
      dueDate: '2026-07-31',
      today: '2026-07-31',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-08-31');
  });

  it('moves the last business day of October 2026, a Saturday the 31st, to Friday the 30th', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'weekday' } },
        basis: 'dueDate',
      },
      dueDate: '2026-09-30',
      today: '2026-09-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-10-30');
  });

  it('moves the last day of each month from January 31 to February 28', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'monthly', interval: 1, on: { position: -1, day: 'day' } },
        basis: 'dueDate',
      },
      dueDate: '2026-01-31',
      today: '2026-01-31',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-02-28');
  });

  it('moves rent on the 1st to the 1st of the next month', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'monthly', interval: 1, on: null }, basis: 'dueDate' },
      dueDate: '2026-03-01',
      today: '2026-03-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-04-01');
  });

  it('moves a haircut every 6 weeks by completion date to 6 weeks after the haircut', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'weekly', interval: 6, days: [] }, basis: 'completionDate' },
      dueDate: '2026-06-01',
      today: '2026-06-10',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-07-22');
  });

  it('moves a yearly repeat to the same date a year later', () => {
    const next = toNextDueDate({
      repeat: { rule: { frequency: 'yearly', interval: 1 }, basis: 'dueDate' },
      dueDate: '2026-12-18',
      today: '2026-12-18',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2027-12-18');
  });

  it('moves a weekly push-ups task finished late on Friday to next Monday, not to the missed Wednesday', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        basis: 'dueDate',
      },
      dueDate: '2026-06-01',
      today: '2026-06-05',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });
});
