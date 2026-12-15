import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';

import { emptyCustomRepeat } from '../../src/due-dialog/custom-repeat.domain';
import { customRepeatMachine } from '../../src/due-dialog/custom-repeat.machine';
import { toMonthlyOnOptions } from '../../src/due-dialog/due-dialog';

describe('custom repeat page machine', () => {
  it('keeps Every 3 when Day is chosen again', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'intervalChanged', interval: '3' });
    actor.send({ type: 'unitChosen', unit: 'days' });

    expect(actor.getSnapshot().context.draft.interval).toBe('3');
  });

  it('checks and unchecks Skip weekends', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'skipWeekendsToggled' });
    const checked = actor.getSnapshot().context.draft.skipWeekends;
    actor.send({ type: 'skipWeekendsToggled' });

    expect([checked, actor.getSnapshot().context.draft.skipWeekends]).toEqual([true, false]);
  });

  it('chooses the due date weekday when Week is chosen with no days', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'unitChosen', unit: 'weeks' });

    expect(actor.getSnapshot().context.draft.days).toEqual(['thursday']);
  });

  it('stays open with the same-weekday error after every 7 days with Skip weekends', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'intervalChanged', interval: '7' });
    actor.send({ type: 'skipWeekendsToggled' });
    actor.send({ type: 'backPressed' });

    expect(actor.getSnapshot().status).toBe('active');
    expect(actor.getSnapshot().context.error).toBe(
      'Every 7 days, or any multiple of 7, always lands on the same day of the week. ' +
        'Turn off Skip weekends or change the number.'
    );
  });

  it('clears the error when the draft changes', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'intervalChanged', interval: '0' });
    actor.send({ type: 'backPressed' });
    const error = actor.getSnapshot().context.error;
    actor.send({ type: 'intervalChanged', interval: '2' });

    expect([error, actor.getSnapshot().context.error]).toEqual([
      'Enter how often it repeats as a number from 1 to 999.',
      null,
    ]);
  });

  it('refuses a weekly repeat with no days', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'unitChosen', unit: 'weeks' });
    actor.send({ type: 'dayToggled', day: 'thursday' });
    actor.send({ type: 'backPressed' });

    expect(actor.getSnapshot().context.error).toBe('Choose at least one day.');
  });

  it('refuses specific dates with no date', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'typeChosen', repeatType: 'specificDates' });
    actor.send({ type: 'backPressed' });

    expect(actor.getSnapshot().context.error).toBe('Choose at least one date.');
  });

  it('toggles specific dates and finishes with the chosen dates', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'typeChosen', repeatType: 'specificDates' });
    actor.send({ type: 'dateToggled', date: '2027-01-20' });
    actor.send({ type: 'dateToggled', date: '2027-01-28' });
    actor.send({ type: 'dateToggled', date: '2027-01-20' });
    actor.send({ type: 'backPressed' });

    expect(actor.getSnapshot().status).toBe('done');
    expect(actor.getSnapshot().output?.dates).toEqual(['2027-01-28']);
  });

  it('starts the calendar on the due date month and moves it', () => {
    const actor = createActor(customRepeatMachine, {
      input: { draft: emptyCustomRepeat, dueDate: '2027-01-14' },
    }).start();

    actor.send({ type: 'monthShifted', change: 1 });
    const shifted = actor.getSnapshot().context.month;
    actor.send({ type: 'thisMonthPressed', today: '2026-12-15' });

    expect([shifted, actor.getSnapshot().context.month]).toEqual(['2027-02', '2026-12']);
  });
});

describe('month choices of the custom repeat page', () => {
  it('offers the day, the 2nd Thursday, and the last day for January 14', () => {
    expect(toMonthlyOnOptions('2027-01-14')).toEqual([
      { value: 'day', label: 'On the 14th' },
      { value: 'position', label: 'On the 2nd Thursday' },
      { value: 'lastDay', label: 'On the last day' },
    ]);
  });

  it('offers the 4th and the last Monday for January 25', () => {
    expect(toMonthlyOnOptions('2027-01-25').map(({ label }) => label)).toEqual([
      'On the 25th',
      'On the 4th Monday',
      'On the last Monday',
      'On the last day',
    ]);
  });

  it('offers only the last Sunday for January 31', () => {
    expect(toMonthlyOnOptions('2027-01-31').map(({ label }) => label)).toEqual([
      'On the 31st',
      'On the last Sunday',
      'On the last day',
    ]);
  });
});
