import { screen, userEvent } from '@testing-library/react-native';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { getDayRows, openDayPage, timed } from '../../_fixtures/day-timeline/day-pages';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTimedRun, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the whole day', () => {
  it('opens from Home with the rows of today, and goes back to Home', async () => {
    await withPhoneScreen(async () => {
      const user = userEvent.setup();
      await openDayPage('/', '2026-12-23T08:48', [
        timed('Morning', '2026-12-23T06:30', '2026-12-23T08:40'),
        timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30'),
      ]);

      await user.press(await screen.findByRole('link', { name: 'See the whole day' }));

      expect(screen).toHavePathname('/day');
      await screen.findByLabelText('Today, Dec 23');
      const rows = getDayRows('Today, Dec 23');
      expect(rows).toHaveLength(3);
      expect(rows[0]).toHaveTextContent('6:30Morningdone');
      expect(rows[1]).toHaveTextContent('8:40Free time1 h 20 min');
      expect(rows[2]).toHaveTextContent('10:00Housework1 h 30 min');
      expect(rows[1]).toHaveStyle({ backgroundColor: '#FBEEDB' });
      expect(rows[2]).not.toHaveStyle({ backgroundColor: '#FBEEDB' });
      expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();

      await user.press(screen.getByRole('button', { name: 'Back' }));

      expect(screen).toHavePathname('/');
    });
  });

  it('reads each day that you move to, with no first or last day', async () => {
    const user = userEvent.setup();
    const { calendarApi } = await openDayPage('/day', '2026-12-23T08:00', []);
    expect(await screen.findByText('Nothing is planned today.')).toBeOnTheScreen();
    calendarApi.dayEvents = [timed('Dentist', '2026-12-26T14:00', '2026-12-26T14:45')];

    await user.press(screen.getByRole('button', { name: 'Next day' }));
    await user.press(screen.getByRole('button', { name: 'Next day' }));
    await user.press(screen.getByRole('button', { name: 'Next day' }));

    await screen.findByLabelText('Saturday, Dec 26');
    expect(getDayRows('Saturday, Dec 26')[0]).toHaveTextContent('14:00Dentist45 min');
    expect(calendarApi.readDates).toEqual(['2026-12-24', '2026-12-25', '2026-12-26']);
    expect(screen.getByRole('button', { name: 'Next day' })).toBeEnabled();

    for (let day = 0; day < 6; day += 1) {
      await user.press(screen.getByRole('button', { name: 'Previous day' }));
    }

    expect(screen.getByRole('heading', { name: 'Sunday, Dec 20' })).toBeOnTheScreen();
    expect(await screen.findByText('Nothing is planned on this day.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Previous day' })).toBeEnabled();
  });

  it('says that a day could not be loaded, and shows it after Try again', async () => {
    const user = userEvent.setup();
    const { calendarApi } = await openDayPage('/day', '2026-12-23T08:00', []);
    await screen.findByText('Nothing is planned today.');
    calendarApi.failsRead = true;
    await user.press(screen.getByRole('button', { name: 'Next day' }));
    expect(await screen.findByText('Your day could not be loaded.')).toBeOnTheScreen();
    calendarApi.failsRead = false;
    calendarApi.dayEvents = [timed('Work', '2026-12-24T09:00', '2026-12-24T17:00')];

    await user.press(screen.getByRole('button', { name: 'Try again' }));

    await screen.findByLabelText('Tomorrow, Dec 24');
    expect(getDayRows('Tomorrow, Dec 24')[0]).toHaveTextContent('9:00Work8 h');
  });

  it('keeps the run bar during a run', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    await openTimedRun([toRoutine('morning', 'Morning routine', [makeBed])], [makeBed]);
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(screen.getByRole('tab', { name: 'Home' }));

    await user.press(await screen.findByRole('link', { name: 'See the whole day' }));

    expect(await screen.findByText('Nothing is planned today.')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: /^Open the run of Morning routine/ })
    ).toBeOnTheScreen();
  });

  it('leaves out a task that is due today', async () => {
    const calendarApi = new CalendarApiFake();
    calendarApi.events = [timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30')];
    const due = { date: '2026-12-23', time: '09:00', isOptional: false };
    const clients = createAppClientsFake({
      calendarApi,
      taskApi: new TaskApiFake([{ ...toTask('rent', 'Pay the rent', [5]), due }]),
      clock: new ClockClientFake(new Date('2026-12-23T08:00:00.000Z')),
      deviceTimeZone: new DeviceTimeZoneFake('UTC'),
    });
    await openTasks(clients, '/day');

    await screen.findByLabelText('Today, Dec 23');

    const rows = getDayRows('Today, Dec 23');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('4:00Free time6 h');
    expect(rows[1]).toHaveTextContent('10:00Housework1 h 30 min');
    expect(screen.queryByText('Pay the rent')).toBeNull();
  });
});
