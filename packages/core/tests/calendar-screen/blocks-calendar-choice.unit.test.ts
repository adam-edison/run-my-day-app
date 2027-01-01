import { describe, expect, it, vi } from 'vitest';

import type {
  CalendarApiInterface,
  ChooseBlocksCalendarsResult,
} from '../../src/calendar-screen/calendar-screen';
import { openCalendarPage, toStatus } from '../_fixtures/calendar-screen/calendar-page';

describe('blocks calendar choices on the Calendar page', () => {
  it('saves the next choice after the one that is being saved, with every press in it', async () => {
    const firstSave = Promise.withResolvers<ChooseBlocksCalendarsResult>();
    const save = vi
      .fn<CalendarApiInterface['chooseBlocksCalendars']>()
      .mockReturnValueOnce(firstSave.promise)
      .mockResolvedValueOnce({ type: 'chosen', status: toStatus(['work', 'family']) });
    const actor = await openCalendarPage(toStatus(['family']), save);

    actor.send({ type: 'blocksCalendarToggled', calendarId: 'workouts' });
    actor.send({ type: 'blocksCalendarToggled', calendarId: 'work' });
    actor.send({ type: 'blocksCalendarToggled', calendarId: 'workouts' });
    const wantedDuringSave = actor.getSnapshot().context.wantedIds;
    firstSave.resolve({ type: 'chosen', status: toStatus(['family', 'workouts']) });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    expect(wantedDuringSave).toEqual(['family', 'work']);
    expect(save.mock.calls.map(([request]) => request.calendarIds)).toEqual([
      ['family', 'workouts'],
      ['family', 'work'],
    ]);
    expect(actor.getSnapshot().context.status).toEqual(toStatus(['work', 'family']));
  });

  it('saves once when two presses during a save cancel each other', async () => {
    const firstSave = Promise.withResolvers<ChooseBlocksCalendarsResult>();
    const save = vi
      .fn<CalendarApiInterface['chooseBlocksCalendars']>()
      .mockReturnValueOnce(firstSave.promise);
    const actor = await openCalendarPage(toStatus([]), save);

    actor.send({ type: 'blocksCalendarToggled', calendarId: 'family' });
    actor.send({ type: 'blocksCalendarToggled', calendarId: 'work' });
    actor.send({ type: 'blocksCalendarToggled', calendarId: 'work' });
    firstSave.resolve({ type: 'chosen', status: toStatus(['family']) });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    expect(save).toHaveBeenCalledOnce();
  });

  it('goes back to the last saved choice when a save fails', async () => {
    const save = vi
      .fn<CalendarApiInterface['chooseBlocksCalendars']>()
      .mockResolvedValueOnce({ type: 'chosen', status: toStatus(['family']) })
      .mockRejectedValueOnce(new Error('The server did not answer'));
    const actor = await openCalendarPage(toStatus([]), save);

    actor.send({ type: 'blocksCalendarToggled', calendarId: 'family' });
    actor.send({ type: 'blocksCalendarToggled', calendarId: 'work' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    expect(save).toHaveBeenCalledTimes(2);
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
