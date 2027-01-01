import { describe, expect, it, vi } from 'vitest';

import type { CalendarApiInterface } from '../../src/calendar-screen/calendar-screen';
import { openCalendarPage, toStatus } from '../_fixtures/calendar-screen/calendar-page';

describe('blocks calendar choices on the Calendar page', () => {
  it('sends every press right away, with every earlier press in it', async () => {
    const save = vi
      .fn<CalendarApiInterface['chooseBlocksCalendars']>()
      .mockResolvedValue({ type: 'chosen', status: toStatus(['work', 'family']) });
    const actor = await openCalendarPage(toStatus(['family']), save);

    actor.send({ type: 'blocksCalendarToggled', calendarId: 'workouts' });
    actor.send({ type: 'blocksCalendarToggled', calendarId: 'work' });
    actor.send({ type: 'blocksCalendarToggled', calendarId: 'workouts' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    expect(save.mock.calls.map(([request]) => request.calendarIds)).toEqual([
      ['family', 'workouts'],
      ['family', 'workouts', 'work'],
      ['family', 'work'],
    ]);
    expect(actor.getSnapshot().context.status).toEqual(toStatus(['work', 'family']));
  });

  it('shows the choice that the server has when a save fails', async () => {
    const save = vi
      .fn<CalendarApiInterface['chooseBlocksCalendars']>()
      .mockRejectedValueOnce(new Error('The server did not answer'));
    const findStatus = vi
      .fn<CalendarApiInterface['findCalendarStatus']>()
      .mockResolvedValueOnce(toStatus([]))
      .mockResolvedValueOnce(toStatus(['family']));
    const actor = await openCalendarPage(toStatus([]), save, findStatus);

    actor.send({ type: 'blocksCalendarToggled', calendarId: 'work' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    expect(actor.getSnapshot().context.message).toBe('chooseFailed');
    expect(actor.getSnapshot().context.status).toEqual(toStatus(['family']));
  });

  it('keeps the earlier choice and the message when the server does not answer at all', async () => {
    const save = vi
      .fn<CalendarApiInterface['chooseBlocksCalendars']>()
      .mockRejectedValueOnce(new Error('The server did not answer'));
    const findStatus = vi
      .fn<CalendarApiInterface['findCalendarStatus']>()
      .mockResolvedValueOnce(toStatus(['family']))
      .mockRejectedValueOnce(new Error('The server did not answer'));
    const actor = await openCalendarPage(toStatus(['family']), save, findStatus);

    actor.send({ type: 'blocksCalendarToggled', calendarId: 'work' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    expect(actor.getSnapshot().context.message).toBe('chooseFailed');
    expect(actor.getSnapshot().context.status).toEqual(toStatus(['family']));
  });

  it('loads the calendars again when a chosen one is no longer in Google', async () => {
    const save = vi
      .fn<CalendarApiInterface['chooseBlocksCalendars']>()
      .mockResolvedValueOnce({ type: 'calendarMissing' });
    const actor = await openCalendarPage(toStatus(['family']), save);

    actor.send({ type: 'blocksCalendarToggled', calendarId: 'work' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    expect(save).toHaveBeenCalledOnce();
    expect(actor.getSnapshot().context.message).toBe('chosenCalendarMissing');
    expect(actor.getSnapshot().context.status).toEqual(toStatus(['family']));
  });
});
