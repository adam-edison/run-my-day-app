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

    await openSettings(createAppClientsFake({ deviceTimeZone }), '/settings/day-and-time');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: /^Time zone, / }));
    await user.type(screen.getByLabelText('Search time zones'), 'xyzzy');

    expect(screen.getByText('No time zone matches "xyzzy".')).toBeOnTheScreen();
    expect(screen.queryAllByRole('radio')).toEqual([]);
  });

  it('lists only GMT-11 zones, including Midway, Pago Pago, and Niue, after typing "-11"', async () => {
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(createAppClientsFake({ deviceTimeZone }), '/settings/day-and-time');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: /^Time zone, / }));
    await user.type(screen.getByLabelText('Search time zones'), '-11');

    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toHaveTextContent(/^\(GMT-11\) /);
    }
    expect(
      screen.getByRole('radio', { name: '(GMT-11) American Samoa Time - Midway' })
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('radio', { name: '(GMT-11) American Samoa Time - Pago Pago' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: '(GMT-11) Niue Time - Alofi' })).toBeOnTheScreen();
  });

  it('lists Automatic first, then only GMT+0 zones including UTC and Abidjan, after typing "UTC" on a UTC device', async () => {
    const deviceTimeZone = new DeviceTimeZoneFake('UTC');

    await openSettings(createAppClientsFake({ deviceTimeZone }), '/settings/day-and-time');
    const user = userEvent.setup();
    await user.press(
      await screen.findByRole('button', {
        name: 'Time zone, Automatic: (GMT+0) Coordinated Universal Time',
      })
    );
    await user.type(screen.getByLabelText('Search time zones'), 'UTC');

    const [automatic, ...zones] = screen.getAllByRole('radio');
    expect(automatic).toHaveTextContent('Automatic: (GMT+0) Coordinated Universal Time');
    for (const zone of zones) {
      expect(zone).toHaveTextContent(/^\(GMT\+0\) /);
    }
    expect(
      screen.getByRole('radio', { name: '(GMT+0) Coordinated Universal Time' })
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('radio', { name: '(GMT+0) Greenwich Mean Time - Abidjan' })
    ).toBeOnTheScreen();
  });

  it('lists only Automatic and UTC after typing "coordinated" on a UTC device, and saves UTC when it is chosen', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake([
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ]);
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
    await user.type(screen.getByLabelText('Search time zones'), 'coordinated');
    const radios = screen.getAllByRole('radio');

    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveTextContent('Automatic: (GMT+0) Coordinated Universal Time');
    expect(radios[0]).toBeChecked();
    expect(radios[1]).toHaveTextContent('(GMT+0) Coordinated Universal Time');

    await user.press(screen.getByRole('radio', { name: '(GMT+0) Coordinated Universal Time' }));

    expect(
      await screen.findByRole('button', { name: 'Time zone, (GMT+0) Coordinated Universal Time' })
    ).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('shows the whole list with an empty search after the sheet is closed and opened again', async () => {
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(createAppClientsFake({ deviceTimeZone }), '/settings/day-and-time');
    const user = userEvent.setup();
    const timeZoneButton = await screen.findByRole('button', { name: /^Time zone, / });
    await user.press(timeZoneButton);
    await user.type(screen.getByLabelText('Search time zones'), 'mumbai');
    await user.press(screen.getByRole('button', { name: 'Close' }));
    await user.press(screen.getByRole('button', { name: /^Time zone, / }));

    expect(screen.getByLabelText('Search time zones')).toHaveDisplayValue('');
    expect(
      screen.getByRole('radio', { name: '(GMT-8) Pacific Time - Los Angeles' })
    ).toBeOnTheScreen();
  });

  it('keeps the time zone and saves nothing when the sheet is closed after a search', async () => {
    const dayAndTimeApi = new DayAndTimeApiFake();
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');

    await openSettings(
      createAppClientsFake({ dayAndTimeApi, deviceTimeZone }),
      '/settings/day-and-time'
    );
    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: /^Time zone, / }));
    await user.type(screen.getByLabelText('Search time zones'), 'mumbai');
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(
      screen.getByRole('button', {
        name: 'Time zone, Automatic: (GMT-5) Eastern Time - New York City',
      })
    ).toBeOnTheScreen();
    expect(dayAndTimeApi.savedRequests).toEqual([]);
  });
});
