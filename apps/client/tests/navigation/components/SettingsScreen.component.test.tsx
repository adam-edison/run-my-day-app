import type { CalendarStatus } from '@run-my-day/core/calendar';
import { act, userEvent, waitFor } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import {
  gardenId,
  homeId,
  toCategory,
  toTag,
  workId,
} from '../../../../../packages/core/tests/_fixtures/label/labels';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { FailingDayAndTimeApiFake } from '../../_fakes/day-and-time/failing-day-and-time-api.fake';
import { LabelApiFake } from '../../_fakes/label/label-api.fake';
import { ThemeChoiceFake } from '../../_fakes/theme/theme-choice.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('settings page', () => {
  it('lists the seven groups in order, each with its current value', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });
    const dayAndTimeApi = new DayAndTimeApiFake([
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '05:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ]);
    const themeChoice = new ThemeChoiceFake('dark');

    const labelApi = new LabelApiFake([
      toCategory(workId, 'Work'),
      toTag(homeId, 'Home'),
      toTag(gardenId, 'Garden', { parentId: homeId }),
    ]);

    await openSettings(createAppClientsFake({ calendarApi, dayAndTimeApi, themeChoice, labelApi }));

    expect(await screen.findByText('Day starts at 05:00')).toBeOnTheScreen();
    const rows = screen.getAllByRole('link');
    expect(rows).toHaveLength(7);
    expect(rows[0]).toHaveTextContent('CalendarNot connected');
    expect(rows[1]).toHaveTextContent('Music libraryNo tracks yet');
    expect(rows[2]).toHaveTextContent('AnnouncementsReady');
    expect(rows[3]).toHaveTextContent('Categories1');
    expect(rows[4]).toHaveTextContent('Tags2');
    expect(rows[5]).toHaveTextContent('Day and timeDay starts at 05:00');
    expect(rows[6]).toHaveTextContent('DisplayDark');
    expect(screen.queryByTestId('settings-problem')).toBeNull();
  });

  it('shows the default start of the day, 04:00, before any settings are saved', async () => {
    await openSettings(createAppClientsFake({ dayAndTimeApi: new DayAndTimeApiFake() }));

    expect(await screen.findByText('Day starts at 04:00')).toBeOnTheScreen();
  });

  it('keeps the rows with blank values when the server does not answer', async () => {
    const calendarApi = new CalendarApiFake({ state: 'notConnected' });
    calendarApi.failsStatus = true;
    const dayAndTimeApi = new FailingDayAndTimeApiFake(new Error('The server did not answer'));

    await openSettings(createAppClientsFake({ calendarApi, dayAndTimeApi }));

    const rows = await screen.findAllByRole('link');
    expect(rows).toHaveLength(7);
    expect(rows[0]).toHaveTextContent(/^Calendar$/);
    expect(rows[5]).toHaveTextContent(/^Day and time$/);
  });

  it.each<{ status: CalendarStatus; value: string }>([
    {
      status: {
        state: 'connected',
        daysAhead: 2,
        lastReadAt: null,
        calendars: [],
        blocksCalendar: null,
      },
      value: 'Connected',
    },
    { status: { state: 'calendarsUnavailable', daysAhead: 2 }, value: 'Connected' },
    {
      status: { state: 'notConfigured', missingSettings: ['GOOGLE_CLIENT_ID'] },
      value: 'Not connected',
    },
  ])('shows "$value" without a warning for the state $status.state', async ({ status, value }) => {
    const calendarApi = new CalendarApiFake(status);

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(await screen.findByText(value)).toBeOnTheScreen();
    expect(screen.queryByTestId('settings-problem')).toBeNull();
  });

  it.each<{ status: CalendarStatus; value: string }>([
    { status: { state: 'reconnectNeeded', daysAhead: 2 }, value: 'Reconnect needed' },
    { status: { state: 'clientRefused', daysAhead: 2 }, value: 'Not working' },
  ])('shows the warning icon and "$value" for the state $status.state', async input => {
    const calendarApi = new CalendarApiFake(input.status);

    await openSettings(createAppClientsFake({ calendarApi }));

    expect(await screen.findByText(input.value)).toBeOnTheScreen();
    expect(
      screen.getByTestId('settings-problem', { includeHiddenElements: true })
    ).toBeOnTheScreen();
  });

  it.each([
    { name: /^Calendar/, address: '/settings/calendar' },
    { name: /^Music library/, address: '/settings/music-library' },
    { name: /^Day and time/, address: '/settings/day-and-time' },
    { name: /^Display/, address: '/settings/display' },
  ])('opens $address with one press, and comes back with Back', async ({ name, address }) => {
    await openSettings(createAppClientsFake());
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name }));
    expect(screen).toHavePathname(address);
    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(screen).toHavePathname('/settings');
  });

  it.each(['/settings/calendar', '/settings/day-and-time', '/settings/display'])(
    'opens Settings with Back when %s was opened at its own address',
    async address => {
      await openSettings(createAppClientsFake(), address);
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'Back' }));

      expect(screen).toHavePathname('/settings');
    }
  );

  it('shows the end of a disconnect that finishes after the return to Settings', async () => {
    const calendarApi = new CalendarApiFake({ state: 'calendarsUnavailable', daysAhead: 2 });
    const clients = createAppClientsFake({ calendarApi });

    await openSettings(clients);
    expect(await screen.findByText('Connected')).toBeOnTheScreen();
    calendarApi.status = { state: 'notConnected' };
    await act(async () => clients.deviceData.notify('calendarDisconnected'));

    expect(await screen.findByText('Not connected')).toBeOnTheScreen();
  });

  it('clears a value that the server no longer sends on the return to Settings', async () => {
    const calendarApi = new CalendarApiFake({ state: 'calendarsUnavailable', daysAhead: 2 });

    await openSettings(createAppClientsFake({ calendarApi }));
    const user = userEvent.setup();
    expect(await screen.findByText('Connected')).toBeOnTheScreen();
    await user.press(screen.getByRole('link', { name: /^Display/ }));
    calendarApi.failsStatus = true;
    await user.press(await screen.findByRole('button', { name: 'Back' }));

    await waitFor(() => expect(screen.queryByText('Connected')).toBeNull());
    expect(screen.getAllByRole('link')[0]).toHaveTextContent(/^Calendar$/);
  });

  it('shows the new values after changes on the pages', async () => {
    await openSettings(createAppClientsFake({ dayAndTimeApi: new DayAndTimeApiFake() }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: /^Day and time/ }));
    await user.press(await screen.findByRole('button', { name: 'Day starts at, 04:00' }));
    await user.press(screen.getByRole('menuitem', { name: '05:00' }));
    await screen.findByRole('button', { name: 'Day starts at, 05:00' });
    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(await screen.findByText('Day starts at 05:00')).toBeOnTheScreen();
  });
});
