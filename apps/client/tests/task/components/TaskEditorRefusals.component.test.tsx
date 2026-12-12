import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskSaveApiFake } from '../../_fakes/task/failing-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task editor refusals', () => {
  it('explains a refused change to Done and keeps the typed title', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new FailingTaskSaveApiFake(task, 'doneByHand');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A task becomes Done only through its steps. Mark its steps done to complete it.'
    );
    expect(title).toHaveDisplayValue('Pay rent Friday');
  });

  it('explains a step save refused for a repeated step and keeps the typed title', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new FailingTaskSaveApiFake(task, 'stepIdsRepeated');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A step appears twice in this save. Open the task again to load its steps.'
    );
    expect(title).toHaveDisplayValue('Pay rent Friday');
  });
});
