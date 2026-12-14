import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSettings } from '../../_fixtures/day-and-time/settings-routes';

describe('time zone search', () => {
  it('lists only Pacific Time with its offset after typing "los ang", and saves it when chosen', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(createAppClientsFake({ dayAndTimeApi, deviceTimeZone }));
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', {
        name: 'Time zone, Automatic: (GMT-5) Eastern Time - New York City',
      })
    );
    await user.type(screen.getByLabelText('Search time zones'), 'los ang');

    expect(screen.getAllByRole('radio')).toHaveLength(1);
    await user.press(screen.getByRole('radio', { name: '(GMT-8) Pacific Time - Los Angeles' }));

    expect(
      await screen.findByRole('button', { name: 'Time zone, (GMT-8) Pacific Time - Los Angeles' })
    ).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/Los_Angeles',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('says no time zone matches "xyzzy" and lists no time zone', async () => {
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(createAppClientsFake({ deviceTimeZone }));
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: /^Time zone, / }));
    await user.type(screen.getByLabelText('Search time zones'), 'xyzzy');

    expect(screen.getByText('No time zone matches "xyzzy".')).toBeOnTheScreen();
    expect(screen.queryAllByRole('radio')).toEqual([]);
  });

  it('lists only the three GMT-11 zones after typing "-11"', async () => {
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(createAppClientsFake({ deviceTimeZone }));
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: /^Time zone, / }));
    await user.type(screen.getByLabelText('Search time zones'), '-11');

    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(
      screen.getByRole('radio', { name: '(GMT-11) American Samoa Time - Midway' })
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('radio', { name: '(GMT-11) American Samoa Time - Pago Pago' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: '(GMT-11) Niue Time - Alofi' })).toBeOnTheScreen();
  });

  it('lists Automatic first and Abidjan among the GMT+0 zones after typing "UTC" on a UTC device', async () => {
    const deviceTimeZone = new DeviceTimeZoneFake('UTC');

    await openSettings(createAppClientsFake({ deviceTimeZone }));
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', {
        name: 'Time zone, Automatic: (GMT+0) Greenwich Mean Time - Abidjan',
      })
    );
    await user.type(screen.getByLabelText('Search time zones'), 'UTC');

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(26);
    expect(radios[0]).toHaveTextContent('Automatic: (GMT+0) Greenwich Mean Time - Abidjan');
    expect(
      screen.getByRole('radio', { name: '(GMT+0) Greenwich Mean Time - Abidjan' })
    ).toBeOnTheScreen();
  });

  it('shows the whole list with an empty search after the dialog is cancelled and opened again', async () => {
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(createAppClientsFake({ deviceTimeZone }));
    const user = userEvent.setup();
    const timeZoneButton = await screen.findByRole('button', { name: /^Time zone, / });
    await user.press(timeZoneButton);
    await user.type(screen.getByLabelText('Search time zones'), 'mumbai');
    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    await user.press(screen.getByRole('button', { name: /^Time zone, / }));

    expect(screen.getByLabelText('Search time zones')).toHaveDisplayValue('');
    expect(
      screen.getByRole('radio', { name: '(GMT-8) Pacific Time - Los Angeles' })
    ).toBeOnTheScreen();
  });
});
