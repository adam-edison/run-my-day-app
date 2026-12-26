import { describe, expect, it } from 'vitest';

import { toEditedEnds } from '../../src/due-dialog/due-dialog';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('repeat count panel in the due date dialog', () => {
  it('opens the repeat count panel when End by a repeat count is chosen', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });

    expect(actor.getSnapshot().value).toEqual({ open: 'endCount' });
  });

  it('sets the typed count and closes the panel', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '10' });
    actor.send({ type: 'endCountSet' });

    expect(actor.getSnapshot().value).toEqual({ open: 'date' });
    expect(toEditedEnds(actor.getSnapshot().context)).toEqual({
      choice: 'afterCount',
      date: '',
      count: '10',
    });
  });

  it('refuses a count of 0, keeps the panel open, and clears the error when the count changes', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '0' });
    actor.send({ type: 'endCountSet' });
    const refusal = actor.getSnapshot().context.countError;
    const state = actor.getSnapshot().value;
    actor.send({ type: 'endCountChanged', count: '3' });

    expect(refusal).toBe('Enter a number of times from 1 to 999.');
    expect(state).toEqual({ open: 'endCount' });
    expect(actor.getSnapshot().context.countError).toBeNull();
  });

  it('goes back to the set end date when the panel closes without Set', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'onDate', today: '2026-12-14' });
    actor.send({ type: 'endDatePressed', date: '2026-12-30' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '4' });
    actor.send({ type: 'endCountClosed' });

    expect(actor.getSnapshot().value).toEqual({ open: 'date' });
    expect(toEditedEnds(actor.getSnapshot().context)).toEqual({
      choice: 'onDate',
      date: '2026-12-30',
      count: '',
    });
  });

  it('keeps the typed count for the next time when the panel is left, and keeps the ends as they were', () => {
    const { actor } = startDueDialog();
    const due = { date: '2026-12-14', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat: null, today: '2026-12-14' });
    actor.send({ type: 'presetChosen', preset: 'daily' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '5' });
    actor.send({ type: 'endCountSet' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });
    actor.send({ type: 'endCountChanged', count: '12' });
    actor.send({ type: 'endCountLeft' });
    const endsAfterLeaving = toEditedEnds(actor.getSnapshot().context);
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-14' });

    expect(endsAfterLeaving).toEqual({ choice: 'afterCount', date: '', count: '5' });
    expect(toEditedEnds(actor.getSnapshot().context).count).toBe('12');
  });
});
