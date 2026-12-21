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

describe('calendar in the due date dialog', () => {
  it('puts the pressed day into the field, and saves it only when Set date is pressed', async () => {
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
      title: 'Renew passport',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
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
    const dialog = screen.getByLabelText('Choose the due date');
    expect(within(dialog).getByText('December 2026')).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'December 24, 2026' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(within(dialog).getByLabelText('Date')).toHaveDisplayValue('2026-12-24');
    expect(within(dialog).getByRole('button', { name: 'December 24, 2026' })).toHaveProp(
      'aria-pressed',
      true
    );
    expect(taskApi.savedRequests).toEqual([]);
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(screen.getByLabelText('Due')).toHaveDisplayValue('2026-12-24');
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2026-12-24', time: null, isOptional: false },
    ]);
  });

  it('moves the calendar to March 2027 when 2027-03-05 is typed in the field', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-20', time: null, isOptional: false },
      repeat: null,
      title: 'Renew passport',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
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

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    const dateField = within(dialog).getByLabelText('Date');
    await user.clear(dateField);
    await user.type(dateField, '2027-03-05');

    expect(within(dialog).getByText('March 2027')).toBeOnTheScreen();
    expect(within(dialog).getByRole('button', { name: 'March 5, 2027' })).toHaveProp(
      'aria-pressed',
      true
    );
  });

  it('shows the next month, the previous month, and this month without changing the field', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2027-03-05', time: null, isOptional: false },
      repeat: null,
      title: 'Renew passport',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Renew passport',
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

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    expect(within(dialog).getByText('March 2027')).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Show the next month' }));
    expect(within(dialog).getByText('April 2027')).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Show the previous month' }));
    await user.press(within(dialog).getByRole('button', { name: 'Show the previous month' }));
    expect(within(dialog).getByText('February 2027')).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Show this month' }));

    expect(within(dialog).getByText('December 2026')).toBeOnTheScreen();
    expect(within(dialog).getByLabelText('Date')).toHaveDisplayValue('2027-03-05');
  });
});
