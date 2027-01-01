import type { CalendarEventsRead } from '@run-my-day/core/calendar';
import type { CalendarApiInterface } from '@run-my-day/core/calendar-screen';
import { describe, expect, it, vi } from 'vitest';

import { DeviceCalendarClient } from '../../../src/device-data/api/device-calendar.client';
import { openDeviceCalendar, toTimedEvent } from '../../_fixtures/device-data/device-calendar';

const morning = toTimedEvent('Morning', '2026-12-23T07:00:00.000Z', '2026-12-23T08:00:00.000Z');
const work = toTimedEvent('Work', '2026-12-23T09:00:00.000Z', '2026-12-23T17:00:00.000Z');

describe('device calendar events on SQLite', () => {
  it('reads from the server when the device has no saved events', async () => {
    const { calendar } = await openDeviceCalendar([morning]);

    expect(await calendar.findEvents()).toEqual({
      events: [morning],
      lastReadAt: '2026-12-23T08:00:00.000Z',
      blocksCalendarReads: [{ id: 'blocks', lastReadAt: '2026-12-23T08:00:00.000Z' }],
      daysAhead: 2,
    });
  });

  it('gives the saved events after the app starts again without the server', async () => {
    const { calendar, server, deviceData } = await openDeviceCalendar([morning]);
    await calendar.readEvents();
    server.failsRead = true;

    const restarted = new DeviceCalendarClient({ deviceData, serverApi: server });
    const { events } = await restarted.findEvents();

    expect(events).toEqual([morning]);
  });

  it('keeps the saved events when a later read fails', async () => {
    const { calendar, server } = await openDeviceCalendar([morning]);
    await calendar.readEvents();
    server.failsRead = true;

    await expect(calendar.readEvents()).rejects.toThrow('The server did not answer');

    expect((await calendar.findEvents()).events).toEqual([morning]);
  });

  it('fails without saved events when the server fails, and works after the server is back', async () => {
    const { calendar, server } = await openDeviceCalendar([morning]);
    server.failsRead = true;

    await expect(calendar.findEvents()).rejects.toThrow('The server did not answer');
    server.failsRead = false;

    expect((await calendar.findEvents()).events).toEqual([morning]);
  });

  it('fails without saved events when the wait ends before the server answers', async () => {
    const { calendar, server } = await openDeviceCalendar([morning]);
    server.holdRead();
    const wait = new AbortController();

    const read = calendar.findEvents(wait.signal);
    wait.abort();

    await expect(read).rejects.toThrow('The wait for the server ended');
  });

  it('replaces the saved events with the next read, and tells the pages', async () => {
    const { calendar, server, deviceData } = await openDeviceCalendar([morning]);
    await calendar.readEvents();
    const listener = vi.fn();
    deviceData.subscribe(listener);
    server.events = [work];

    await calendar.readEvents();

    expect(listener.mock.calls).toEqual([['calendarRead', undefined]]);
    expect((await calendar.findEvents()).events).toEqual([work]);
  });

  it('asks the server once for two reads at the same time', async () => {
    const { calendar, server } = await openDeviceCalendar([morning]);

    await Promise.all([calendar.readEvents(), calendar.readEvents()]);

    expect(server.readCount).toBe(1);
  });

  it('reads again after another blocks calendar is chosen', async () => {
    const { calendar, server } = await openDeviceCalendar([morning]);
    await calendar.readEvents();
    server.events = [work];

    await calendar.chooseBlocksCalendars({ calendarIds: ['other'] }, new AbortController().signal);

    expect((await calendar.findEvents()).events).toEqual([work]);
  });

  it('forgets the saved events after a disconnect, even when the next read fails', async () => {
    const { calendar, server } = await openDeviceCalendar([morning]);
    await calendar.readEvents();
    server.failsRead = true;

    await calendar.disconnectCalendar();

    await expect(calendar.findEvents()).rejects.toThrow('The server did not answer');
  });

  it('tells the pages about a disconnect that finishes after its page closed', async () => {
    const { calendar, server, deviceData } = await openDeviceCalendar([morning]);
    server.failsRead = true;
    const page: CalendarApiInterface = calendar;
    const disconnect = vi.spyOn(server, 'disconnectCalendar');
    const listener = vi.fn();
    deviceData.subscribe(listener);

    await page.disconnectCalendar(AbortSignal.abort());

    expect(disconnect).toHaveBeenCalledWith(expect.objectContaining({ aborted: false }));
    expect(listener.mock.calls).toEqual([['calendarDisconnected', undefined]]);
  });

  it('ignores a read of the earlier calendar that finishes after another calendar is chosen', async () => {
    const { calendar, server } = await openDeviceCalendar([work]);
    const heldRead = Promise.withResolvers<CalendarEventsRead>();
    vi.spyOn(server, 'readEvents').mockReturnValueOnce(heldRead.promise);
    const earlierRead = calendar.readEvents();

    await calendar.chooseBlocksCalendars({ calendarIds: ['other'] }, new AbortController().signal);
    await calendar.readEvents();
    heldRead.resolve({
      events: [morning],
      lastReadAt: null,
      blocksCalendarReads: [],
      daysAhead: 2,
    });
    await earlierRead;

    expect((await calendar.findEvents()).events).toEqual([work]);
  });

  it('keeps the events of one user out of the database of another user', async () => {
    const ada = await openDeviceCalendar([morning]);
    await ada.calendar.readEvents();
    const grace = await openDeviceCalendar([work]);

    expect((await grace.calendar.findEvents()).events).toEqual([work]);
    expect((await ada.calendar.findEvents()).events).toEqual([morning]);
  });

  it('keeps a read that one user started away from the next user of the device', async () => {
    const ada = await openDeviceCalendar([morning]);
    const grace = await openDeviceCalendar([work]);
    const adaAnswer = Promise.withResolvers<CalendarEventsRead>();
    vi.spyOn(ada.server, 'readEvents').mockReturnValueOnce(adaAnswer.promise);
    const adaRead = ada.calendar.readEvents();
    await vi.waitFor(() => expect(ada.server.readEvents).toHaveBeenCalledOnce());
    vi.spyOn(ada.deviceData, 'whenOpen').mockImplementation(() => grace.deviceData.whenOpen());
    ada.server.events = [work];

    const graceRead = await ada.calendar.findEvents();
    adaAnswer.resolve({
      events: [morning],
      lastReadAt: null,
      blocksCalendarReads: [],
      daysAhead: 2,
    });
    await adaRead;

    expect(graceRead.events).toEqual([work]);
    expect((await grace.calendar.findEvents()).events).toEqual([work]);
  });
});
