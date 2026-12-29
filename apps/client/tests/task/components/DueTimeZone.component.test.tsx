import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { toSavableTask } from '../../_fixtures/task/savable-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const monday = '2026-12-21T15:00:00.000Z';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('time zone of a due time', () => {
  it('shows no time zone without a due time, and "Wherever I am" as soon as a time is typed', async () => {
    const task = {
      ...toSavableTask('Call Tokyo office', 'ready'),
      due: { date: '2026-12-23', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    expect(within(dialog).queryByRole('button', { name: /^Time zone, / })).toBeNull();
    await user.type(within(dialog).getByLabelText('Time'), '01:00');

    expect(
      within(dialog).getByRole('button', { name: 'Time zone, Wherever I am' })
    ).toBeOnTheScreen();
  });

  it('lists "Wherever I am" and your time zone first, and saves Tokyo found by search', async () => {
    const task = {
      ...toSavableTask('Call Tokyo office', 'ready'),
      due: { date: '2026-12-23', time: '01:00', isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    await user.press(screen.getByRole('button', { name: 'Time zone, Wherever I am' }));
    const [first, second] = screen.getAllByRole('radio');
    expect(first).toHaveTextContent('Wherever I am');
    expect(second).toHaveTextContent('(GMT-5) Eastern Time - New York City');
    await user.type(screen.getByLabelText('Search time zones'), 'tokyo');
    await user.press(screen.getByRole('radio', { name: /Tokyo/ }));

    expect(screen.getByLabelText('Date')).toHaveDisplayValue('2026-12-23');
    expect(screen.getByLabelText('Time')).toHaveDisplayValue('01:00');
    expect(screen.getByText('Tomorrow (Tue 22nd) 11:00 in New York')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
    ]);
    expect(
      screen.getByRole('button', { name: 'Due, Tomorrow (Tue 22nd) 11:00' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Time zone, 01:00, Tokyo' })).toBeOnTheScreen();
  });

  it('opens in London on the time in New York, and keeps the time in the box for "Wherever I am"', async () => {
    const task = {
      ...toSavableTask('Call the New York office', 'ready'),
      due: {
        date: '2026-12-22',
        time: '09:00',
        timeZone: 'America/New_York',
        isOptional: false,
      },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('Europe/London');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Time zone, 09:00, New York' }));
    expect(screen.getByLabelText('Time')).toHaveDisplayValue('09:00');
    expect(screen.getByText('14:00 in London')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Time zone, New York' }));
    await user.press(screen.getByRole('radio', { name: 'Wherever I am' }));
    expect(screen.getByLabelText('Time')).toHaveDisplayValue('09:00');
    expect(screen.queryByText('14:00 in London')).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-22', time: '09:00', isOptional: false },
    ]);
    expect(screen.queryByRole('button', { name: /^Time zone, / })).toBeNull();
  });

  it('gives the time zone back on Undo', async () => {
    const task = {
      ...toSavableTask('Call the New York office', 'ready'),
      due: {
        date: '2026-12-22',
        time: '09:00',
        timeZone: 'America/New_York',
        isOptional: false,
      },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('Europe/London');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Time zone, 09:00, New York' }));
    await user.press(screen.getByRole('button', { name: 'Time zone, New York' }));
    await user.press(screen.getByRole('radio', { name: 'Wherever I am' }));
    await user.press(screen.getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(taskApi.tasks[0]?.due).toEqual({
      date: '2026-12-22',
      time: '09:00',
      isOptional: false,
    });
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Time zone, 09:00, New York' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.due).toEqual(task.due);
  });

  it('shows the time zone of a Done task without a way to change it', async () => {
    const task = {
      ...toSavableTask('Call the New York office', 'done'),
      due: {
        date: '2026-12-22',
        time: '09:00',
        timeZone: 'America/New_York',
        isOptional: false,
      },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('Europe/London');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }), '/tasks/a');

    expect(await screen.findByLabelText('Time zone, 09:00, New York')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Time zone, / })).toBeNull();
  });

  it('moves a task to your tomorrow from its menu, and names the time where you are', async () => {
    const task = {
      ...toSavableTask('Call Tokyo office', 'ready'),
      due: { date: '2026-12-22', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.longPress(
      await screen.findByRole('link', { name: 'Call Tokyo office, Today 11:00' }),
      { duration: 600 }
    );
    await user.press(screen.getByRole('menuitem', { name: 'Tomorrow' }));

    expect(await screen.findByText('Due Tomorrow (Tue 22nd) 11:00.')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.due).toEqual({
      date: '2026-12-23',
      time: '01:00',
      timeZone: 'Asia/Tokyo',
      isOptional: false,
    });
  });

  it('adds a task with a time zone, and shows the time where you are on the Date chip', async () => {
    const taskApi = new TaskApiFake([], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openAddWindow(user);

    await user.type(screen.getByLabelText('Task title'), 'Call Tokyo office');
    await user.press(screen.getByRole('button', { name: 'Date' }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.type(within(dialog).getByLabelText('Date'), '2026-12-23');
    await user.type(within(dialog).getByLabelText('Time'), '01:00');
    await user.press(screen.getByRole('button', { name: 'Time zone, Wherever I am' }));
    await user.type(screen.getByLabelText('Search time zones'), 'tokyo');
    await user.press(screen.getByRole('radio', { name: /Tokyo/ }));
    await user.press(screen.getByRole('button', { name: 'Set date' }));

    expect(
      screen.getByRole('button', { name: 'Date, Tomorrow (Tue 22nd) 11:00' })
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks[0]?.due).toEqual({
      date: '2026-12-23',
      time: '01:00',
      timeZone: 'Asia/Tokyo',
      isOptional: false,
    });
  });
});
