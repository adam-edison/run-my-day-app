import { act, fireEvent, userEvent } from '@testing-library/react-native';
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

describe('due date and due time in the task editor', () => {
  it('sets a due date and a due time, saves them, and shows them in the list', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.type(await screen.findByLabelText('Due date'), '2026-12-19');
    await user.press(screen.getByRole('button', { name: 'Close the date picker' }));
    await user.type(screen.getByLabelText('Due time'), '17:00');
    await user.press(screen.getByRole('button', { name: 'Close the time picker' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByText('due tomorrow 17:00')).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-19', time: '17:00' },
    ]);
  });

  it('clears a saved due date when both due fields are emptied', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-19', time: '17:00' },
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.clear(await screen.findByDisplayValue('2026-12-19'));
    await user.clear(screen.getByDisplayValue('17:00'));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByRole('link', { name: 'Submit form' })).toBeOnTheScreen();
    expect(screen.queryByText(/^due /)).toBeNull();
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([null]);
  });

  it('keeps a due time without a due date on screen and does not save it', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Submit form',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.type(await screen.findByLabelText('Due time'), '17:00');
    await user.press(screen.getByRole('button', { name: 'Close the time picker' }));
    await act(() => jest.advanceTimersByTimeAsync(5000));

    expect(screen.getByText('Enter a due date for this time.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Due time')).toHaveDisplayValue('17:00');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('opens the date picker for a typed due date and the time picker for a typed due time', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Submit form',
      steps: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.type(await screen.findByLabelText('Due date'), '2026-12-19');

    expect(screen.getByLabelText('Date')).toHaveDisplayValue('2026-12-19');
    expect(screen.getByRole('button', { name: 'Close the date picker' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close the date picker' }));
    await fireEvent(screen.getByLabelText('Due time'), 'focus');
    await user.type(screen.getByLabelText('Time'), '17:00');

    expect(screen.getByLabelText('Time')).toHaveDisplayValue('17:00');
    expect(screen.getByRole('radio', { name: '17', checked: true })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Close the date picker' })).not.toBeOnTheScreen();
  });
});
