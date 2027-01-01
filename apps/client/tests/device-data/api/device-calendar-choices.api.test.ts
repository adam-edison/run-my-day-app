import type {
  CalendarApiInterface,
  ChooseBlocksCalendarsResult,
} from '@run-my-day/core/calendar-screen';
import { describe, expect, it, vi } from 'vitest';

import { openDeviceCalendar } from '../../_fixtures/device-data/device-calendar';

describe('choices of blocks calendars on the device', () => {
  it('saves a choice that waits for an earlier save, also after its page closed', async () => {
    const { calendar, server } = await openDeviceCalendar();
    const page: CalendarApiInterface = calendar;
    const chosen: ChooseBlocksCalendarsResult = { type: 'chosen', status: server.status };
    const firstSave = Promise.withResolvers<ChooseBlocksCalendarsResult>();
    const save = vi
      .spyOn(server, 'chooseBlocksCalendars')
      .mockReturnValueOnce(firstSave.promise)
      .mockResolvedValue(chosen);
    const closedPage = new AbortController();

    const first = page.chooseBlocksCalendars({ calendarIds: ['workouts'] }, closedPage.signal);
    void page.chooseBlocksCalendars({ calendarIds: ['workouts', 'work'] }, closedPage.signal);
    void page.chooseBlocksCalendars({ calendarIds: ['workouts', 'errands'] }, closedPage.signal);
    closedPage.abort();
    const savesBeforeFirstAnswer = save.mock.calls.length;
    firstSave.resolve(chosen);
    await first;

    expect(savesBeforeFirstAnswer).toBe(1);
    expect(save.mock.calls).toEqual([
      [{ calendarIds: ['workouts'] }, expect.objectContaining({ aborted: false })],
      [{ calendarIds: ['workouts', 'errands'] }, expect.objectContaining({ aborted: false })],
    ]);
  });

  it('saves the next choice after a save that failed', async () => {
    const { calendar, server } = await openDeviceCalendar();
    const save = vi
      .spyOn(server, 'chooseBlocksCalendars')
      .mockRejectedValueOnce(new Error('The server did not answer'))
      .mockResolvedValueOnce({ type: 'chosen', status: server.status });

    await expect(calendar.chooseBlocksCalendars({ calendarIds: ['work'] })).rejects.toThrow(
      'The server did not answer'
    );
    await calendar.chooseBlocksCalendars({ calendarIds: ['family'] });

    expect(save.mock.calls.map(([request]) => request.calendarIds)).toEqual([['work'], ['family']]);
  });
});
