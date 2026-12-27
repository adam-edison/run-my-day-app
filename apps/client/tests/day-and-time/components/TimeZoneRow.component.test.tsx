import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { RefusingDayAndTimeApiFake } from '../../_fakes/day-and-time/refusing-day-and-time-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('time zone choice', () => {
  it('shows the primary time zone when the device reports the alias Europe/Kiev', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('Europe/Kiev');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', {
        name: 'Time zone, Automatic: (GMT+2) Eastern European Time - Kyiv',
      })
    );

    expect(
      screen.getByRole('radio', { name: 'Automatic: (GMT+2) Eastern European Time - Kyiv' })
    ).toBeChecked();
  });

  it('shows Automatic with Coordinated Universal Time chosen for a device set to UTC', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('UTC');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', {
        name: 'Time zone, Automatic: (GMT+0) Coordinated Universal Time',
      })
    );

    expect(
      screen.getByRole('radio', { name: 'Automatic: (GMT+0) Coordinated Universal Time' })
    ).toBeChecked();
    expect(
      screen.getByRole('radio', { name: '(GMT+0) Coordinated Universal Time' })
    ).toBeOnTheScreen();
  });

  it('shows the stored UTC chosen under a grey Automatic row that names Etc/GMT+11, and saves nothing when that row is pressed', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake([
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ]);
    const deviceTimeZone = new DeviceTimeZoneFake('Etc/GMT+11');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', {
        name: 'Time zone, (GMT+0) Coordinated Universal Time',
      })
    );

    const greyRow = screen.getByRole('radio', {
      name: "Automatic: this device's time zone, Etc/GMT+11, is not in the list",
    });

    expect(screen.getAllByRole('radio')[0]).toBe(greyRow);
    expect(greyRow).toBeDisabled();
    expect(greyRow).not.toBeChecked();
    expect(screen.getByRole('radio', { name: '(GMT+0) Coordinated Universal Time' })).toBeChecked();

    await user.press(greyRow);

    expect(greyRow).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Time zone, (GMT+0) Coordinated Universal Time' })
    ).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([]);
  });

  it('shows a time zone message when the server refuses the chosen time zone', async () => {
    const dayAndTimeApi = new RefusingDayAndTimeApiFake('invalidSettings');
    const deviceTimeZone = new DeviceTimeZoneFake('UTC');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', {
        name: 'Time zone, Automatic: (GMT+0) Coordinated Universal Time',
      })
    );
    await user.press(screen.getByRole('radio', { name: '(GMT+0) Coordinated Universal Time' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server does not accept this time zone. Choose another time zone.'
    );
    expect(screen.queryByText(/title/i)).not.toBeOnTheScreen();
  });

  it('saves a fixed time zone when one is chosen, and Automatic with the device zone again', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', {
        name: 'Time zone, Automatic: (GMT-5) Eastern Time - New York City',
      })
    );
    await user.press(screen.getByRole('radio', { name: '(GMT-8) Pacific Time - Los Angeles' }));

    expect(
      await screen.findByRole('button', { name: 'Time zone, (GMT-8) Pacific Time - Los Angeles' })
    ).toBeOnTheScreen();

    await user.press(
      screen.getByRole('button', { name: 'Time zone, (GMT-8) Pacific Time - Los Angeles' })
    );
    await user.press(
      screen.getByRole('radio', { name: 'Automatic: (GMT-5) Eastern Time - New York City' })
    );

    expect(dayAndTimeApi.savedRequests).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/Los_Angeles',
        firstDayOfWeek: 'monday',
      },
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('asks for a time zone and saves nothing when the device time zone is not in the list', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('Etc/GMT+5');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    expect(
      await screen.findByRole('button', { name: 'Time zone, Choose a time zone' })
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Day starts at, 04:00' }));
    await user.press(screen.getByRole('menuitem', { name: '06:00' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a time zone.');
    expect(screen.getByRole('button', { name: 'Day starts at, 06:00' })).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([]);
  });
});
