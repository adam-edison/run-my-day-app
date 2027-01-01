import { act, screen, userEvent } from '@testing-library/react-native';

import { CalendarApiFake } from '../../_fakes/calendar/calendar-api.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toBlock } from '../../_fixtures/block/block-pages';
import { timed } from '../../_fixtures/day-timeline/day-pages';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import {
  createSchedule,
  openSchedule,
  readScheduleRows,
  toReadCalendar,
} from '../../_fixtures/plan-view/schedule-page';
import { toTask } from '../../_fixtures/routine/routine-editor';
import { toTaskView } from '../../_fixtures/task-view/task-view';

const viewId = '7d2bb3d7-0f1c-4b4c-9d8d-1d7f7a0c2f11';
const entries = [{ id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', taskViewId: viewId }];

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the Schedule page while things change', () => {
  it('shows the new time of an event after the calendar is read again', async () => {
    const { calendarApi, deviceData } = await openSchedule({
      blocks: [toBlock('Morning')],
      events: [timed('Morning', '2026-12-28T07:00', '2026-12-28T08:00')],
    });
    await screen.findByRole('link', { name: '7:00, Morning, 0 min of 1 h' });

    calendarApi.events = [timed('Morning', '2026-12-28T08:30', '2026-12-28T09:00')];
    await act(async () => deviceData.notify('calendarRead'));

    expect(
      await screen.findByRole('link', { name: '8:30, Morning, 0 min of 30 min' })
    ).toBeOnTheScreen();
  });

  it('shows a task that you add on another device', async () => {
    const { clients, deviceData } = await openSchedule({
      blocks: [toBlock('Focus', { entries })],
      taskViews: [toTaskView(viewId, 'Everything')],
      events: [timed('Focus', '2026-12-28T07:00', '2026-12-28T08:00')],
    });
    await screen.findByRole('link', { name: '7:00, Focus, 0 min of 1 h' });

    await clients.taskApi.createTask(
      { title: 'Pay rent', status: 'ready' },
      new AbortController().signal
    );
    await act(async () => deviceData.notify('copyReplaced'));

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
  });

  it('reads nothing after a step while Settings covers it, and reads again when you come back', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { blockApi, deviceData } = await openSchedule({ blocks: [toBlock('Morning')] });
    await screen.findByText('No blocks on this day.');
    await user.press(screen.getByRole('button', { name: 'Account' }));
    await user.press(screen.getByRole('menuitem', { name: 'Settings' }));
    await screen.findByRole('heading', { name: 'Settings' });
    const listBlocks = jest.spyOn(blockApi, 'listBlocks');

    await act(async () => deviceData.notify('changeQueued', 'a-finished-task'));
    expect(listBlocks).not.toHaveBeenCalled();
    await user.press(screen.getByRole('button', { name: /^Back/ }));

    expect(await screen.findByText('No blocks on this day.')).toBeOnTheScreen();
    expect(listBlocks).toHaveBeenCalled();
  });

  it('shows the new day as today when the day starts while the page is open', async () => {
    const { clock } = await openSchedule({ now: '2026-12-29T03:59' });
    expect(await screen.findByRole('heading', { name: 'Monday, Dec 28' })).toBeOnTheScreen();

    clock.moment = '2026-12-29T04:00:00.000Z';
    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(screen.getByRole('heading', { name: 'Tuesday, Dec 29' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Previous day' })).toBeDisabled();
  });

  it('shows the plan without a connection, from the copy on the device', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      blocks: [toBlock('Focus', { entries })],
      taskViews: [toTaskView(viewId, 'Everything')],
      tasks: [toTask('5a0f8a52-1b0e-4a43-8a51-0d9a4c3f7e21', 'Write', [10])],
    });
    const clock = { now: () => new Date('2026-12-28T15:00:00.000Z') };
    const clients = createDeviceAppClients(await openDeviceDatabase(), server, clock);
    const events = [timed('Focus', '2026-12-28T20:00', '2026-12-28T21:00')];
    const calendarApi = toReadCalendar(events, '2026-12-28T14:00:00.000Z');
    await openSignedInScreens({ ...clients, calendarApi }, '/blocks');
    await screen.findByRole('link', { name: /^Focus/ });
    await act(async () => server.connectionEvents.change(false));

    await user.press(screen.getByRole('tab', { name: 'Schedule' }));

    expect(await screen.findByRole('link', { name: /Focus, 10 min of 1 h$/ })).toBeOnTheScreen();
    expect(screen.getByText('Write')).toBeOnTheScreen();
  });

  it('says that there are no calendar events before the calendar was ever read', async () => {
    const { clients } = createSchedule({ blocks: [toBlock('Morning')] });

    await openSignedInScreens({ ...clients, calendarApi: new CalendarApiFake() }, '/schedule');

    expect(await screen.findByText('No calendar events yet')).toBeOnTheScreen();
  });

  it('shows a load failure, and the plan after Try again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { clients, blockApi } = createSchedule({
      blocks: [toBlock('Morning')],
      events: [timed('Morning', '2026-12-28T07:00', '2026-12-28T08:00')],
    });
    const failure = jest.spyOn(blockApi, 'listBlocks').mockRejectedValue(new Error('No answer'));
    await openSignedInScreens(clients, '/schedule');
    expect(await screen.findByText('Your schedule could not be loaded.')).toBeOnTheScreen();

    failure.mockRestore();
    await user.press(screen.getByRole('button', { name: 'Try again' }));

    await screen.findByRole('link', { name: /Morning/ });
    expect(readScheduleRows('Monday, Dec 28')).toEqual(['7:00, Morning, 0 min of 1 h']);
  });
});
