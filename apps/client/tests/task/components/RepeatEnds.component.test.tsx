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

describe('the Repeat ends control in the due date dialog', () => {
  it('offers each Repeat ends choice and saves the repeat count with Set date', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority: 'none' as const,
      due: { date: '2026-12-14', time: null },
      repeat: null,
      title: 'Take antibiotics',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take antibiotics',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    expect(within(dialog).queryByRole('button', { name: /^Repeat ends, / })).toBeNull();
    await user.press(within(dialog).getByRole('button', { name: 'Repeat, Does not repeat' }));
    await user.press(screen.getByRole('radio', { name: 'Daily' }));
    await user.press(within(dialog).getByRole('button', { name: 'Repeat ends, Endless' }));
    expect(screen.getByRole('radio', { name: 'Endless' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'End by a repeat count' })).toBeOnTheScreen();
    await user.press(screen.getByRole('radio', { name: 'End by a date' }));
    expect(within(dialog).getByLabelText('End date')).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Repeat ends, End by a date' }));
    await user.press(screen.getByRole('radio', { name: 'End by a repeat count' }));
    await user.type(within(dialog).getByLabelText('Times left'), '2');
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 2 },
      },
    ]);
  });

  it('saves an endless repeat when Endless replaces a repeat count', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority: 'none' as const,
      due: { date: '2026-12-14', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 3 },
      },
      title: 'Take antibiotics',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take antibiotics',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    expect(within(dialog).getByLabelText('Times left')).toHaveDisplayValue('3');
    await user.press(
      within(dialog).getByRole('button', { name: 'Repeat ends, End by a repeat count' })
    );
    await user.press(screen.getByRole('radio', { name: 'Endless' }));
    expect(within(dialog).queryByLabelText('Times left')).toBeNull();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    ]);
  });

  it('puts the date pressed on the end date calendar into the End date field', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority: 'none' as const,
      due: { date: '2026-12-14', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      title: 'Water the garden',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water the garden',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: 'Repeat ends, Endless' }));
    await user.press(screen.getByRole('radio', { name: 'End by a date' }));
    await user.press(within(dialog).getByRole('button', { name: 'Open the end date calendar' }));
    const endCalendar = screen.getByLabelText('Choose the end date');
    expect(within(endCalendar).getByText('December 2026')).toBeOnTheScreen();
    await user.press(within(endCalendar).getByRole('button', { name: 'December 15, 2026' }));
    expect(screen.queryByLabelText('Choose the end date')).toBeNull();
    expect(within(dialog).getByLabelText('End date')).toHaveDisplayValue('2026-12-15');
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'onDate', date: '2026-12-15' },
      },
    ]);
  });

  it('shows an error under an end date before the due date and saves nothing', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority: 'none' as const,
      due: { date: '2026-12-14', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      title: 'Water the garden',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water the garden',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: 'Repeat ends, Endless' }));
    await user.press(screen.getByRole('radio', { name: 'End by a date' }));
    await user.type(within(dialog).getByLabelText('End date'), '2026-12-13');
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(
      within(screen.getByLabelText('Choose the due date')).getByText(
        'Choose an end date after the due date.'
      )
    ).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });
});
