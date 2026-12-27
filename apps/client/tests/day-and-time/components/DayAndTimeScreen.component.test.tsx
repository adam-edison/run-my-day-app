import { userEvent, waitFor } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { FailingDayAndTimeApiFake } from '../../_fakes/day-and-time/failing-day-and-time-api.fake';
import { PendingDayAndTimeSaveApiFake } from '../../_fakes/day-and-time/pending-day-and-time-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('day and time page', () => {
  it('shows 04:00, Automatic with the device time zone, and Monday before any settings are saved', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );

    expect(await screen.findByRole('button', { name: 'Day starts at, 04:00' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', {
        name: 'Time zone, Automatic: (GMT-5) Eastern Time - New York City',
      })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'First day of the week, Monday' })).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([]);
  });

  it('shows the latest saved settings', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake([
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
      {
        effectiveFrom: '2026-12-16T03:00:00.000Z',
        dayStartsAt: '05:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/Los_Angeles',
        firstDayOfWeek: 'sunday',
      },
    ]);

    await openSettings(createAppClientsFake({ dayAndTimeApi }), '/settings/day-and-time');

    expect(await screen.findByRole('button', { name: 'Day starts at, 05:00' })).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Time zone, (GMT-8) Pacific Time - Los Angeles' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'First day of the week, Sunday' })).toBeOnTheScreen();
  });

  it('saves 06:00 with the shown time zone and first day of the week when 06:00 is chosen', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Day starts at, 04:00' }));
    await user.press(screen.getByRole('menuitem', { name: '06:00' }));

    expect(await screen.findByRole('button', { name: 'Day starts at, 06:00' })).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([
      {
        dayStartsAt: '06:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('saves Sunday as the first day of the week when Sunday is chosen', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'First day of the week, Monday' }));
    await user.press(screen.getByRole('menuitem', { name: 'Sunday' }));

    expect(
      await screen.findByRole('button', { name: 'First day of the week, Sunday' })
    ).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'sunday',
      },
    ]);
  });

  it('shows the settings after Try again when the first load failed', async () => {
    const dayAndTimeApi = new FailingDayAndTimeApiFake(new Error('The server did not answer'));

    await openSettings(createAppClientsFake({ dayAndTimeApi }), '/settings/day-and-time');
    const user = userEvent.setup();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your settings could not be loaded.'
    );
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('button', { name: 'Day starts at, 04:00' })).toBeOnTheScreen();
  });

  it('opens no menu while a choice is saved, and opens it again after the save', async () => {
    const dayAndTimeApi = new PendingDayAndTimeSaveApiFake();

    await openSettings(createAppClientsFake({ dayAndTimeApi }), '/settings/day-and-time');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Day starts at, 04:00' }));
    await user.press(screen.getByRole('menuitem', { name: '06:00' }));
    const firstDay = screen.getByRole('button', { name: 'First day of the week, Monday' });
    await user.press(firstDay);

    expect(firstDay).toBeDisabled();
    expect(screen.queryByRole('menuitem', { name: 'Sunday' })).toBeNull();

    dayAndTimeApi.finishSave();
    await waitFor(() => expect(firstDay).toBeEnabled());
    await user.press(firstDay);

    expect(screen.getByRole('menuitem', { name: 'Sunday' })).toBeOnTheScreen();
  });
});
