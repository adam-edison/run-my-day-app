import { act, screen, userEvent, within } from '@testing-library/react-native';

import { BlockApiFake } from '../../_fakes/block/block-api.fake';
import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openDayPage, timed } from '../../_fixtures/day-timeline/day-pages';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTimedRun, passSeconds, toRunTask } from '../../_fixtures/routine-run/timed-run';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('Home', () => {
  it('is the chosen area, and shows the date, the free time left, and the next event', async () => {
    await withPhoneScreen(async () => {
      await openDayPage('/', '2026-12-23T08:48', [
        timed('Morning', '2026-12-23T06:30', '2026-12-23T08:40'),
        timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30'),
      ]);

      expect(await screen.findByText('Free time')).toBeOnTheScreen();
      expect(screen.getByText('1 h 12 min left')).toBeOnTheScreen();
      expect(screen.getByText('Housework')).toBeOnTheScreen();
      expect(screen.getByText('10:00')).toBeOnTheScreen();
      expect(screen.getByRole('heading', { name: 'Today' })).toBeOnTheScreen();
      expect(screen.getByText('Wed, Dec 23')).toBeOnTheScreen();
      const areas = within(screen.getByLabelText('Areas')).getAllByRole('tab');
      expect(areas.map(area => area.props.accessibilityLabel)).toEqual([
        'Home',
        'Plan',
        'Progress',
        'Music',
      ]);
      expect(screen.getByRole('tab', { name: 'Home' })).toBeSelected();
    });
  });

  it('hides Next after the last event of today', async () => {
    await openDayPage('/', '2026-12-23T18:00', [
      timed('Work', '2026-12-23T09:00', '2026-12-23T17:00'),
    ]);

    expect(await screen.findByText('For the rest of the day')).toBeOnTheScreen();
    expect(screen.queryByText('Next')).toBeNull();
  });

  it('says that nothing is planned on a day with no events, and offers to add a block', async () => {
    await openDayPage('/', '2026-12-23T08:00', []);
    const user = userEvent.setup();

    expect(await screen.findByText('Nothing is planned today.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add a block' }));

    expect(screen.getByRole('tab', { name: 'Block' })).toBeSelected();
    expect(screen.getByLabelText('Block name')).toBeOnTheScreen();
  });

  it('does not offer to add a block on a day with an event', async () => {
    await openDayPage('/', '2026-12-23T08:00', [
      timed('Work', '2026-12-23T09:00', '2026-12-23T17:00'),
    ]);

    expect(await screen.findByText('Work')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add a block' })).toBeNull();
  });

  it('says that the day could not be loaded, and shows it after Try again', async () => {
    const calendarApi = new CalendarApiFake();
    calendarApi.failsRead = true;
    await openTasks(createAppClientsFake({ calendarApi }), '/');
    expect(await screen.findByText('Your day could not be loaded.')).toBeOnTheScreen();
    calendarApi.failsRead = false;

    await userEvent.setup().press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Nothing is planned today.')).toBeOnTheScreen();
  });

  it('shows the day while the device has no copy of the blocks yet', async () => {
    const blockApi = new BlockApiFake();
    jest.spyOn(blockApi, 'listBlocks').mockRejectedValue(new Error('No copy of the blocks yet'));

    await openTasks(createAppClientsFake({ blockApi }), '/');

    expect(await screen.findByText('Nothing is planned today.')).toBeOnTheScreen();
  });

  it('shows the new time of an event when a new read is saved', async () => {
    const { calendarApi, clients } = await openDayPage('/', '2026-12-23T08:00', [
      timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30'),
    ]);
    expect(await screen.findByText('2 h left')).toBeOnTheScreen();
    calendarApi.events = [timed('Housework', '2026-12-23T11:00', '2026-12-23T12:30')];

    await act(async () => clients.deviceData.notify('calendarRead'));

    expect(await screen.findByText('3 h left')).toBeOnTheScreen();
    expect(screen.getByText('11:00')).toBeOnTheScreen();
  });

  it('changes Now when an event starts', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-23T09:59:30.000Z') });
    const calendarApi = new CalendarApiFake();
    calendarApi.events = [timed('Housework', '2026-12-23T10:00', '2026-12-23T11:30')];
    const clients = createAppClientsFake({
      calendarApi,
      clock: { now: () => new Date() },
      deviceTimeZone: new DeviceTimeZoneFake('UTC'),
    });
    await openTasks(clients, '/');
    expect(await screen.findByText('1 min left')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(30_000));

    expect(screen.getByText('1 h 30 min left')).toBeOnTheScreen();
    expect(screen.queryByText('Free time')).toBeNull();
    jest.useRealTimers();
  });

  it('shows the paused run in Now with no run bar, and opens the run', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    await openTimedRun([toRoutine('morning', 'Morning routine', [makeBed])], [makeBed]);
    await user.press(screen.getByRole('button', { name: 'Pause' }));
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));

    await user.press(screen.getByRole('tab', { name: 'Home' }));

    const runs = await screen.findAllByRole('link', { name: /^Open the run of / });
    expect(runs).toHaveLength(1);
    expect(runs[0]).toHaveTextContent('NowMake bedPausedMorning routine');

    await user.press(runs[0]!);

    expect(screen).toHavePathname('/routines/morning/run');
  });

  it('shows the overtime of a step that waits for Done', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const pack = toRunTask('Pack gym bag', [
      { title: 'Pack gym bag', estimateSeconds: 60, waitForDone: true },
    ]);
    await openTimedRun([toRoutine('gym', 'Gym routine', [pack])], [pack]);
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(screen.getByRole('tab', { name: 'Home' }));

    await passSeconds(120);

    const run = screen.getByRole('link', { name: /^Open the run of Gym routine/ });
    expect(run).toHaveTextContent('NowPack gym bag+1:00Gym routine');
    jest.useRealTimers();
  });

  it('shows the calendar again when the last step of a run ends', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-21T12:00:00.000Z') });
    const user = userEvent.setup();
    const stretch = toRunTask('Stretch', [{ title: 'Stretch', estimateSeconds: 60 }]);
    await openTimedRun([toRoutine('gym', 'Gym routine', [stretch])], [stretch]);
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));
    await user.press(screen.getByRole('tab', { name: 'Home' }));
    expect(screen.getByRole('link', { name: /^Open the run of Gym routine/ })).toBeOnTheScreen();

    await passSeconds(61);

    expect(screen.queryByRole('link', { name: /^Open the run of/ })).toBeNull();
    expect(screen.getByText('Nothing is planned today.')).toBeOnTheScreen();
    jest.useRealTimers();
  });

  it('shows the run above the message when the day could not be loaded', async () => {
    const user = userEvent.setup();
    const makeBed = toRunTask('Make bed');
    const morning = toRoutine('morning', 'Morning routine', [makeBed]);
    const { clients } = await openTimedRun([morning], [makeBed]);
    jest.spyOn(clients.calendarApi, 'findEvents').mockRejectedValue(new Error('No server'));
    await user.press(screen.getByRole('button', { name: 'Minimize routine' }));

    await user.press(screen.getByRole('tab', { name: 'Home' }));

    expect(await screen.findByText('Your day could not be loaded.')).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: /^Open the run of Morning routine/ })
    ).toHaveTextContent(/^NowMake bed/);
  });
});
