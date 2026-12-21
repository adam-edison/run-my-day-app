import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { openTasks } from './task-routes';

export async function openCustomRepeatPage(dueDate: string) {
  const task = {
    id: 'a',
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    status: 'ready' as const,
    priority: 'none' as const,
    notes: '',
    due: { date: dueDate, time: null, isOptional: false },
    repeat: null,
    title: 'Water plants',
    groups: [],
    steps: [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Water plants',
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
  await user.press(within(dialog).getByRole('button', { name: 'Repeat, Does not repeat' }));
  await user.press(screen.getByRole('radio', { name: 'Custom' }));
  return { taskApi, user, dialog };
}
