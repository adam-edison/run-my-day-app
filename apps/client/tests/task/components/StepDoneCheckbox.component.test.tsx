import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('step done checkbox', () => {
  it('hides the done circle in select mode and shows it again after the steps are copied', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      status: 'ready' as const,
      due: null,
      repeat: null,
      title: 'Clean kitchen',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    await screen.findByLabelText('Title');

    expect(screen.getByRole('checkbox', { name: 'Mark Dishes done' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Select steps' }));

    expect(screen.getByRole('checkbox', { name: 'Select Dishes' })).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox', { name: 'Mark Dishes done' })).toBeNull();

    await user.press(screen.getByRole('checkbox', { name: 'Select Dishes' }));
    await user.press(screen.getByRole('button', { name: 'Copy 1 step' }));

    expect(screen.queryByRole('checkbox', { name: 'Select Dishes' })).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Mark Dishes done' })).toBeOnTheScreen();
  });
});
