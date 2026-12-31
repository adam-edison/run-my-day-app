import { userEvent } from '@testing-library/react-native';
import { screen, within } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('an extra completion in History', () => {
  it('shows "Extra completion" on the row of the task, and the due date in its details', async () => {
    const historyApi = new HistoryApiFake([
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-18T14:00:00.000Z',
        itemType: 'task',
        itemId: 'a',
        eventType: 'extraCompletion',
        changes: { due: { date: '2026-12-24', time: null, isOptional: false } },
      },
    ]);
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ historyApi, taskApi, clock }), '/history');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(
      await screen.findByRole('button', {
        name: '09:00, Get ready for the gym, Extra completion, Task',
      })
    );

    const dialog = screen.getByLabelText('Get ready for the gym');
    const due = within(dialog).getByLabelText('Due');
    expect(within(due).getByText('Dec 24')).toBeOnTheScreen();
  });
});
