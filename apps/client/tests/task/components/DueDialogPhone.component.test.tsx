import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the due date dialog at phone width', () => {
  it('opens with the date and time shown with no pencil, and takes typing and Done in the Date field', async () => {
    await withPhoneScreen(async () => {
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
      const dialog = screen.getByLabelText('Choose the due date');
      expect(within(dialog).getByLabelText('Date')).toHaveDisplayValue('2026-12-19');
      expect(within(dialog).getByLabelText('Time')).toHaveDisplayValue('17:00');
      expect(within(dialog).getByRole('button', { name: 'Open the clock' })).toBeEnabled();
      expect(within(dialog).queryByRole('button', { name: 'Type the date and time' })).toBeNull();
      expect(within(dialog).getByLabelText('Date')).toBeEnabled();
      expect(within(dialog).getByLabelText('Time')).toBeEnabled();
      expect(within(dialog).getByLabelText('Date')).toHaveProp('enterKeyHint', 'done');
      expect(within(dialog).getByLabelText('Time')).toHaveProp('enterKeyHint', 'done');
      await user.clear(within(dialog).getByLabelText('Date'));
      await user.type(within(dialog).getByLabelText('Date'), '2026-12-24', {
        submitEditing: true,
      });
      await act(() => jest.advanceTimersByTimeAsync(1000));

      expect(screen.queryByLabelText('Choose the due date')).toBeNull();
      expect(screen.getByLabelText('Due')).toHaveDisplayValue('2026-12-24 17:00');
      expect(taskApi.savedRequests.map(request => request.due)).toEqual([
        { date: '2026-12-24', time: '17:00', isOptional: false },
      ]);
    });
  });

  it('shows no pencil at desktop width and takes typing in the Date field at once', async () => {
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
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Open the due date dialog' }));
    const dialog = screen.getByLabelText('Choose the due date');

    expect(within(dialog).queryByRole('button', { name: 'Type the date and time' })).toBeNull();
    expect(within(dialog).getByLabelText('Date')).toBeEnabled();
    expect(within(dialog).getByLabelText('Time')).toBeEnabled();
  });
});
