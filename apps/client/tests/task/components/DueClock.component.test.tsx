import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the clock dial in the due date dialog', () => {
  it('chooses hour 17 and minute 15 on the dial, presses Set time and Set date, and saves 17:15', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-19', time: null, isOptional: false },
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

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dateDialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dateDialog).getByRole('button', { name: 'Open the clock' }));
    const dialog = screen.getByLabelText('Choose the due time');
    await user.press(within(dialog).getByRole('radio', { name: '17' }));
    expect(within(dateDialog).getByLabelText('Time')).toHaveDisplayValue('17:00');
    await user.press(within(dialog).getByRole('radio', { name: '15' }));
    expect(within(dateDialog).getByLabelText('Time')).toHaveDisplayValue('17:15');
    await user.press(within(dialog).getByRole('button', { name: 'Set time' }));
    expect(screen.queryByLabelText('Choose the due time')).toBeNull();
    expect(taskApi.savedRequests).toEqual([]);
    await user.press(within(dateDialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(screen.getByLabelText('Due')).toHaveDisplayValue('2026-12-19 17:15');
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-19', time: '17:15', isOptional: false },
    ]);
  });

  it('chooses hour 09 alone on the dial, presses Set time and Set date, and saves 09:00', async () => {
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

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dateDialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dateDialog).getByRole('button', { name: 'Open the clock' }));
    const dialog = screen.getByLabelText('Choose the due time');
    expect(within(dialog).getByRole('radio', { name: '17', checked: true })).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('radio', { name: '09' }));
    await user.press(within(dialog).getByRole('button', { name: 'Set time' }));
    await user.press(within(dateDialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByLabelText('Due')).toHaveDisplayValue('2026-12-19 09:00');
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-19', time: '09:00', isOptional: false },
    ]);
  });

  it('keeps 17:00 in the date dialog when the X closes the clock after hour 08 is chosen', async () => {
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

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dateDialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dateDialog).getByRole('button', { name: 'Open the clock' }));
    const dialog = screen.getByLabelText('Choose the due time');
    await user.press(within(dialog).getByRole('radio', { name: '08' }));
    expect(within(dateDialog).getByLabelText('Time')).toHaveDisplayValue('08:00');
    await user.press(within(dialog).getByRole('button', { name: 'Close' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due time')).toBeNull();
    expect(within(dateDialog).getByLabelText('Time')).toHaveDisplayValue('17:00');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('goes from the minute marks back to the hours with the header and changes 17:15 to 08:00', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-19', time: '17:15', isOptional: false },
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

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dateDialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dateDialog).getByRole('button', { name: 'Open the clock' }));
    const dialog = screen.getByLabelText('Choose the due time');
    await user.press(within(dialog).getByRole('button', { name: 'Choose the minute, now 15' }));
    expect(within(dialog).getByRole('radio', { name: '15', checked: true })).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Choose the hour, now 17' }));
    await user.press(within(dialog).getByRole('radio', { name: '08' }));
    await user.press(within(dialog).getByRole('button', { name: 'Set time' }));
    await user.press(within(dateDialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByLabelText('Due')).toHaveDisplayValue('2026-12-19 08:00');
  });
});
