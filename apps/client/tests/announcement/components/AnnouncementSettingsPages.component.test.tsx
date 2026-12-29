import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { AnnouncementPlayerFake } from '../../_fakes/announcement/announcement-player.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('settings pages of a routine and a task', () => {
  it('opens the routine from its settings page when the address of that page was opened', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([routine], [shower]);
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning/settings');

    await user.press(await screen.findByRole('button', { name: 'Back to the routine' }));

    expect(await screen.findByLabelText(/^Move Shower/)).toBeOnTheScreen();
  });

  it('opens the task from its settings page when the address of that page was opened', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const user = userEvent.setup();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a/settings');

    await user.press(await screen.findByRole('button', { name: 'Back to the task' }));

    expect(await screen.findByDisplayValue('Get ready for the gym')).toBeOnTheScreen();
  });

  it('says once that a deleted routine cannot be found', async () => {
    const { clients } = createRoutineClients([], []);

    await openTasks(clients, '/routines/morning/settings');

    expect(await screen.findByText('This routine could not be found.')).toBeOnTheScreen();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('says once that a deleted task cannot be found', async () => {
    const taskApi = new TaskApiFake([]);

    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a/settings');

    expect(await screen.findByText('This task could not be found.')).toBeOnTheScreen();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('says a step that you start alone, and nothing of a routine', async () => {
    const announcementPlayer = new AnnouncementPlayerFake();
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const user = userEvent.setup();
    await openTasks(
      createAppClientsFake({ taskApi, announcementPlayer }),
      '/tasks/a/steps/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'
    );

    await user.press(await screen.findByRole('button', { name: 'Start this step now' }));

    await waitFor(() =>
      expect(announcementPlayer.readTexts()).toEqual(['Pack gym bag, 5 minutes'])
    );
  });
});
