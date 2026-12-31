import { describe, expect, it } from 'vitest';

import { toTaskEditorDetails } from '../../src/task-editor/task-editor-details.helpers';

const moment = {
  dayAndTimeHistory: [],
  deviceTimeZone: 'America/New_York',
  now: '2026-12-21T15:00:00.000Z',
};

const daily = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
};

describe('task details in the editor', () => {
  it('describes an overdue daily task that ends after 3 times and was done once, by the date in the user time zone', () => {
    const details = toTaskEditorDetails(
      {
        due: { date: '2026-12-18', time: '08:00', isOptional: false },
        completedDue: null,
        status: 'ready',
        repeat: { ...daily, ends: { type: 'afterCount', count: 3, completedCount: 1 } },
        lastCompletedAt: '2026-12-21T03:30:00.000Z',
        postponeCount: 0,
      },
      moment
    );

    expect(details).toEqual({
      dueText: 'Fri 08:00',
      timeZoneText: '',
      isOverdue: true,
      repeatText: 'Daily',
      repeatEndText: 'After 3 times, 2 left',
      missedText: 'Keep them all',
      lastDoneText: 'Sun',
      postponedText: '',
    });
  });

  it('names the year of a date in another year, the end date of a repeat, and no end for an endless repeat', () => {
    const task = {
      due: { date: '2027-01-14', time: '', isOptional: false },
      completedDue: null,
      status: 'ready' as const,
      lastCompletedAt: null,
      postponeCount: 0,
    };
    const onDate = toTaskEditorDetails(
      { ...task, repeat: { ...daily, ends: { type: 'onDate', date: '2027-12-31' } } },
      moment
    );
    const endless = toTaskEditorDetails(
      { ...task, repeat: { ...daily, ends: { type: 'never' } } },
      moment
    );

    expect(onDate.dueText).toBe('Jan 14 2027');
    expect(onDate.repeatEndText).toBe('On Dec 31 2027');
    expect(endless.repeatEndText).toBe('');
    expect(endless.lastDoneText).toBe('');
  });

  it('says when a task without a repeat was last done only while its extra completions are on', () => {
    const task = {
      due: { date: '', time: '', isOptional: false },
      completedDue: null,
      status: 'ready' as const,
      repeat: null,
      lastCompletedAt: '2026-12-21T14:00:00.000Z',
      postponeCount: 0,
    };

    const on = toTaskEditorDetails({ ...task, extraCompletions: true }, moment);
    const off = toTaskEditorDetails({ ...task, extraCompletions: false }, moment);

    expect([on.lastDoneText, off.lastDoneText]).toEqual(['Today (Mon 21st)', '']);
  });

  it('says how often the task was postponed', () => {
    const task = {
      due: { date: '2026-12-25', time: '', isOptional: false },
      completedDue: null,
      status: 'ready' as const,
      repeat: null,
      lastCompletedAt: null,
    };

    expect(toTaskEditorDetails({ ...task, postponeCount: 1 }, moment).postponedText).toBe('1 time');
    expect(toTaskEditorDetails({ ...task, postponeCount: 2 }, moment).postponedText).toBe(
      '2 times'
    );
  });

  it('has no text for a task without a due date or a repeat, even when it was done before', () => {
    const details = toTaskEditorDetails(
      {
        due: { date: '', time: '', isOptional: false },
        completedDue: null,
        status: 'done',
        repeat: null,
        lastCompletedAt: '2026-12-15T15:00:00.000Z',
        postponeCount: 0,
      },
      moment
    );

    expect(details).toEqual({
      dueText: '',
      timeZoneText: '',
      isOverdue: false,
      repeatText: '',
      repeatEndText: '',
      missedText: '',
      lastDoneText: '',
      postponedText: '',
    });
  });

  it('names the setting for a missed due date, also the usual choice, and names none without a due date', () => {
    const task = {
      due: { date: '2026-12-25', time: '', isOptional: false },
      completedDue: null,
      status: 'ready' as const,
      repeat: { ...daily, ends: { type: 'never' as const } },
      lastCompletedAt: null,
      postponeCount: 0,
    };
    const optionalDue = { ...task.due, isOptional: true };
    const keepOne = { ...task.repeat, ifMissed: 'stayOverdue' as const };
    const dailyKeepAll = toTaskEditorDetails(task, moment);
    const dailyKeepOne = toTaskEditorDetails({ ...task, repeat: keepOne }, moment);
    const dailySkip = toTaskEditorDetails({ ...task, due: optionalDue }, moment);
    const oneTime = toTaskEditorDetails({ ...task, due: optionalDue, repeat: null }, moment);
    const withoutDate = toTaskEditorDetails(
      { ...task, due: { date: '', time: '', isOptional: false }, repeat: null },
      moment
    );

    expect(dailyKeepAll.missedText).toBe('Keep them all');
    expect(dailyKeepOne.missedText).toBe('Keep just one');
    expect(dailySkip.missedText).toBe('Skip it');
    expect(oneTime.missedText).toBe('Move it to the next day');
    expect(withoutDate.missedText).toBe('');
  });

  it('shows the due date just completed, and not as overdue, while the next one is on its way', () => {
    const details = toTaskEditorDetails(
      {
        due: { date: '2026-12-19', time: '', isOptional: false },
        completedDue: { date: '2026-12-18', time: null, isOptional: false },
        status: 'ready',
        repeat: { ...daily, ends: { type: 'never' } },
        lastCompletedAt: '2026-12-21T14:00:00.000Z',
        postponeCount: 0,
      },
      moment
    );

    expect(details.dueText).toBe('Fri');
    expect(details.isOverdue).toBe(false);
  });

  it('names the time zone of a due time, with the time in that time zone only when yours is another', () => {
    const task = {
      completedDue: null,
      status: 'ready' as const,
      repeat: null,
      lastCompletedAt: null,
      postponeCount: 0,
    };
    const due = { date: '2026-12-22', time: '09:00', isOptional: false };
    const inNewYork = { ...task, due: { ...due, timeZone: 'America/New_York' } };
    const inLondon = { ...moment, deviceTimeZone: 'Europe/London' };

    const away = toTaskEditorDetails(inNewYork, inLondon);
    const atHome = toTaskEditorDetails(inNewYork, moment);
    const automatic = toTaskEditorDetails({ ...task, due }, inLondon);

    expect([away.dueText, away.timeZoneText]).toEqual([
      'Tomorrow (Tue 22nd) 14:00',
      '09:00, New York',
    ]);
    expect([atHome.dueText, atHome.timeZoneText]).toEqual([
      'Tomorrow (Tue 22nd) 09:00',
      'New York',
    ]);
    expect([automatic.dueText, automatic.timeZoneText]).toEqual(['Tomorrow (Tue 22nd) 09:00', '']);
  });
});
