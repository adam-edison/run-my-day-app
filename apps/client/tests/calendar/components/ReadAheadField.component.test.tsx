import type { CalendarStatus } from '@run-my-day/core/calendar';
import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('read ahead setting', () => {
  it('saves a new number of days and shows it in the row', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Read ahead, 2 days' }));
    const field = screen.getByLabelText('Number of days');
    expect(field).toHaveDisplayValue('2');
    await user.clear(field);
    await user.type(field, '30');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'Read ahead, 30 days' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    expect(calendarApi.savedDaysAhead).toEqual([30]);
  });

  it('saves the number with the Enter key', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Read ahead, 2 days' }));
    const field = screen.getByLabelText('Number of days');
    await user.clear(field);
    await user.type(field, '30', { submitEditing: true });

    expect(await screen.findByRole('button', { name: 'Read ahead, 30 days' })).toBeOnTheScreen();
    expect(calendarApi.savedDaysAhead).toEqual([30]);
  });

  it.each(['1', '91', '2.5', ''])('refuses "%s" with a message and saves nothing', async text => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 30,
      lastReadAt: null,
      calendars: [],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Read ahead, 30 days' }));
    const field = screen.getByLabelText('Number of days');
    await user.clear(field);
    await user.type(field, text);
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Use a number from 2 to 90.')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue(text);
    expect(calendarApi.savedDaysAhead).toEqual([]);
  });

  it('removes the message when the number changes', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Read ahead, 2 days' }));
    const field = screen.getByLabelText('Number of days');
    await user.clear(field);
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Use a number from 2 to 90.')).toBeOnTheScreen();
    await user.type(field, '5');

    expect(screen.queryByText('Use a number from 2 to 90.')).toBeNull();
  });

  it('keeps the dialog open with the typed number when the save fails, and saves it on a second try', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [],
      blocksCalendar: null,
    });
    calendarApi.failsReadAhead = true;

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Read ahead, 2 days' }));
    const field = screen.getByLabelText('Number of days');
    await user.clear(field);
    await user.type(field, '30');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('The number of days was not saved. Try again.')
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Number of days')).toHaveDisplayValue('30');

    calendarApi.failsReadAhead = false;
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'Read ahead, 30 days' })).toBeOnTheScreen();
  });

  it('shows the number the server has when the dialog closes after a lost answer', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [],
      blocksCalendar: null,
    });
    calendarApi.losesReadAheadAnswer = true;

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Read ahead, 2 days' }));
    const field = screen.getByLabelText('Number of days');
    await user.clear(field);
    await user.type(field, '30');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText('The number of days was not saved. Try again.')
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(await screen.findByRole('button', { name: 'Read ahead, 30 days' })).toBeOnTheScreen();
  });

  it('drops the typed number when the dialog closes', async () => {
    const calendarApi = new CalendarApiFake({
      state: 'connected',
      daysAhead: 2,
      lastReadAt: null,
      calendars: [],
      blocksCalendar: null,
    });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Read ahead, 2 days' }));
    await user.type(screen.getByLabelText('Number of days'), '0');
    await user.press(screen.getByRole('button', { name: 'Close' }));
    await user.press(await screen.findByRole('button', { name: 'Read ahead, 2 days' }));

    expect(screen.getByLabelText('Number of days')).toHaveDisplayValue('2');
    expect(calendarApi.savedDaysAhead).toEqual([]);
  });

  it.each<CalendarStatus>([
    { state: 'reconnectNeeded', daysAhead: 30 },
    { state: 'calendarsUnavailable', daysAhead: 30 },
    { state: 'clientRefused', daysAhead: 30 },
  ])('shows the row while the connection has the state $state', async status => {
    const calendarApi = new CalendarApiFake(status);

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(await screen.findByRole('button', { name: 'Read ahead, 30 days' })).toBeOnTheScreen();
  });

  it('shows no row while Google Calendar is not connected', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });

    await openSettings(createAppClientsFake({ calendarApi }), '/settings/calendar');

    expect(await screen.findByText('Google Calendar is not connected.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Read ahead/ })).toBeNull();
  });
});
