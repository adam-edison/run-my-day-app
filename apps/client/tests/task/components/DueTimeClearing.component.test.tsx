import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DeviceTimeZoneFake } from '../../_fakes/day-and-time/device-time-zone.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toSavableTask } from '../../_fixtures/task/savable-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const monday = '2026-12-21T15:00:00.000Z';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('due time clearing in the task editor', () => {
  it('clears only the due time when the Time field in the date dialog is emptied', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-19', time: '17:00', isOptional: false },
      repeat: null,
      title: 'Submit form',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    expect(await screen.findByRole('button', { name: 'Due, Sat 17:00' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.clear(within(dialog).getByLabelText('Time'));
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Due, Sat' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-19', time: null, isOptional: false },
    ]);
  });

  it('clears the time with the X, keeps the date and the repeat, and brings the time and its time zone back on Undo', async () => {
    const task = {
      ...toSavableTask('Call the New York office', 'ready'),
      due: {
        date: '2026-12-22',
        time: '09:00',
        timeZone: 'America/New_York',
        isOptional: false,
      },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('Europe/London');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    expect(dialog.getByText('14:00 in London')).toBeOnTheScreen();
    await user.press(dialog.getByRole('button', { name: 'Clear the time' }));

    expect(dialog.getByLabelText('Time')).toHaveDisplayValue('');
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2026-12-22');
    expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeOnTheScreen();
    expect(dialog.queryByRole('button', { name: 'Clear the time' })).toBeNull();
    expect(dialog.queryByRole('button', { name: /^Time zone, / })).toBeNull();
    expect(dialog.queryByText('14:00 in London')).toBeNull();

    await user.press(dialog.getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(taskApi.tasks[0]?.due).toEqual({ date: '2026-12-22', time: null, isOptional: false });
    expect(taskApi.tasks[0]?.repeat).toEqual(task.repeat);

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(taskApi.tasks[0]?.due).toEqual(task.due);
  });

  it('shows the X next to the clock button only while the time field has text', async () => {
    const task = {
      ...toSavableTask('Submit form', 'ready'),
      due: { date: '2026-12-22', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    expect(dialog.queryByRole('button', { name: 'Clear the time' })).toBeNull();
    expect(dialog.getByRole('button', { name: 'Open the clock' })).toBeOnTheScreen();
    await user.type(dialog.getByLabelText('Time'), '0');

    expect(dialog.getByRole('button', { name: 'Clear the time' })).toBeOnTheScreen();
    expect(dialog.getByRole('button', { name: 'Open the clock' })).toBeOnTheScreen();
  });

  it('keeps the time of the task when the dialog is closed after the X', async () => {
    const task = {
      ...toSavableTask('Submit form', 'ready'),
      due: { date: '2026-12-22', time: '17:00', isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.press(dialog.getByRole('button', { name: 'Clear the time' }));
    await user.press(dialog.getByRole('button', { name: 'Close' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: /^Due, .* 17:00$/ })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('removes the error of a time that does not exist with the X', async () => {
    const task = {
      ...toSavableTask('Submit form', 'ready'),
      due: { date: '2026-12-22', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.type(dialog.getByLabelText('Time'), '25:99');
    await user.press(dialog.getByRole('button', { name: 'Set date' }));
    expect(dialog.getByText(/^Enter the time as/)).toBeOnTheScreen();
    await user.press(dialog.getByRole('button', { name: 'Clear the time' }));

    expect(dialog.queryByText(/^Enter the time as/)).toBeNull();
  });

  it('keeps the chosen time zone when another time is typed after the X', async () => {
    const task = {
      ...toSavableTask('Call Tokyo office', 'ready'),
      due: { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
    };
    const taskApi = new TaskApiFake([task], monday);
    const clock = new ClockClientFake(new Date(monday));
    const deviceTimeZone = new DeviceTimeZoneFake('America/New_York');
    await openTasks(createAppClientsFake({ taskApi, clock, deviceTimeZone }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.press(dialog.getByRole('button', { name: 'Clear the time' }));
    await user.type(dialog.getByLabelText('Time'), '10:00');
    await user.press(dialog.getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks[0]?.due).toEqual({
      date: '2026-12-23',
      time: '10:00',
      timeZone: 'Asia/Tokyo',
      isOptional: false,
    });
  });
});
