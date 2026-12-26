import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DayAndTimeApiFake } from '../../_fakes/day-and-time/day-and-time-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('date shortcuts in the due date dialog', () => {
  it('puts today, tomorrow, next week, and next month from Friday, December 18, into the field', async () => {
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
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    const dateField = within(dialog).getByLabelText('Date');
    expect(within(dialog).getByText('Fri 18th')).toBeOnTheScreen();
    expect(within(dialog).getByText('Sat 19th')).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Today (Fri 18th)' }));
    expect(dateField).toHaveDisplayValue('2026-12-18');
    await user.press(within(dialog).getByRole('button', { name: 'Tomorrow (Sat 19th)' }));
    expect(dateField).toHaveDisplayValue('2026-12-19');
    await user.press(within(dialog).getByRole('button', { name: 'Next week' }));
    expect(dateField).toHaveDisplayValue('2026-12-25');
    await user.press(within(dialog).getByRole('button', { name: 'Next month' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(dateField).toHaveDisplayValue('2027-01-18');
    expect(within(dialog).getByText('January 2027')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Due, No due date' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('counts Today from the settings time zone, and starts the weeks on the settings first day', async () => {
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
    const dayAndTimeApi = new DayAndTimeApiFake([
      {
        effectiveFrom: '2026-12-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/Los_Angeles',
        firstDayOfWeek: 'sunday',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, dayAndTimeApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: 'Today (Thu 17th)' }));

    expect(within(dialog).getByLabelText('Date')).toHaveDisplayValue('2026-12-17');
    expect(within(dialog).getByRole('button', { name: 'November 29, 2026' })).toBeOnTheScreen();
  });
});
