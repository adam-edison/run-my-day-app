import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the due date dialog in the task editor', () => {
  it('opens the date dialog on a press of the Due row, sets a typed date, saves it, and shows it in the list', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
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
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    expect(within(dialog).getByText('Due')).toBeOnTheScreen();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeOnTheScreen();
    await user.type(within(dialog).getByLabelText('Date'), '2026-12-19');
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText(/^Choose the due/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Due, Tomorrow (Sat 19th)' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-19', time: null, isOptional: false },
    ]);
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    expect(await screen.findByText('Tomorrow')).toBeOnTheScreen();
  });

  it('sets a typed date and time together with Enter in the Time field and shows both in the Due row', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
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
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    expect(screen.queryByLabelText('Due time')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Open the due time dialog' })).toBeNull();
    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.type(within(dialog).getByLabelText('Date'), '2026-12-19');
    await user.type(within(dialog).getByLabelText('Time'), '08:00', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText(/^Choose the due/)).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Due, Tomorrow (Sat 19th) 08:00' })
    ).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-19', time: '08:00', isOptional: false },
    ]);
  });

  it('closes the date dialog with its X and keeps the due date it had', async () => {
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

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    const dateField = within(dialog).getByLabelText('Date');
    expect(dateField).toHaveDisplayValue('2026-12-19');
    await user.clear(dateField);
    await user.type(dateField, '2026-12-25');
    await user.press(within(dialog).getByRole('button', { name: 'Close' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText(/^Choose the due/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Due, Sat' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('opens the date dialog again when the Due row is pressed after the dialog closes', async () => {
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
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    await user.press(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByLabelText(/^Choose the due/)).toBeNull();
    await user.press(screen.getByRole('button', { name: /^Due, / }));

    expect(screen.getByLabelText('Choose the due date')).toBeOnTheScreen();
  });
});
