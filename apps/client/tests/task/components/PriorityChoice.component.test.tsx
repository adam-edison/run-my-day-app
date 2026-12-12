import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task priority choice', () => {
  it('offers every priority with No priority chosen, and saves Urgent', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Fix sink',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByLabelText('Title');

    expect(screen.getByRole('radio', { name: 'No priority' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Low' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Medium' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'High' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Urgent' })).not.toBeChecked();

    await user.press(screen.getByRole('radio', { name: 'Urgent' }));

    expect(screen.getByRole('radio', { name: 'Urgent' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'No priority' })).not.toBeChecked();
    expect(screen.getByText('Unsaved changes')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('link', { name: 'Fix sink' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.priority)).toEqual(['urgent']);
    expect(taskApi.tasks.map(saved => saved.priority)).toEqual(['urgent']);
  });

  it('shows the saved priority Low as chosen when the task opens', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'low' as const,
      status: 'ready' as const,
      title: 'Clean the stovetop',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Clean the stovetop',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    await screen.findByLabelText('Title');

    expect(screen.getByRole('radio', { name: 'Low' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'No priority' })).not.toBeChecked();
    expect(screen.queryByText('Unsaved changes')).toBeNull();
  });
});
