import { screen, userEvent } from '@testing-library/react-native';

import type { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../app-clients.fake';
import { openTasks } from './task-routes';

export async function openGroupedTask(taskApi: TaskApiFake) {
  await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
  await screen.findAllByLabelText('Group name');
  return userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
}
