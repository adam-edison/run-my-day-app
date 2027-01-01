import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu, openEditorMenu } from '../../_fixtures/form/editor-menu';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('announcement switches', () => {
  it('turns off the end of a routine under "Announce" on its settings page, and saves it', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients, routineApi } = createRoutineClients([routine], [shower]);
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning');

    await chooseInEditorMenu(user, 'Routine settings');
    expect(await screen.findByText('"Morning routine complete"')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Announce' })).toBeOnTheScreen();
    await user.press(screen.getByRole('switch', { name: 'When it ends' }));

    expect(screen.getByRole('switch', { name: 'When it ends' })).not.toBeChecked();
    expect(screen.getByRole('switch', { name: 'When it starts' })).toBeChecked();
    await waitFor(() =>
      expect(routineApi.savedRequests.at(-1)).toMatchObject({ announcesEnd: false })
    );
  });

  it('takes back a routine switch with Undo on the routine page', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients, routineApi } = createRoutineClients([routine], [shower]);
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning');
    await chooseInEditorMenu(user, 'Routine settings');
    await user.press(await screen.findByRole('switch', { name: 'When it starts' }));
    await waitFor(() =>
      expect(routineApi.savedRequests.at(-1)).toMatchObject({ announcesStart: false })
    );

    await user.press(screen.getByRole('button', { name: 'Back to the routine' }));
    await user.press(await screen.findByRole('button', { name: 'Undo' }));

    await waitFor(() =>
      expect(routineApi.savedRequests.at(-1)).toMatchObject({ announcesStart: true })
    );
  });

  it('turns off "Announce this task when it resumes" on the settings page of a task, and saves it', async () => {
    const name = 'Announce this task when it resumes';
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const user = userEvent.setup();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    await chooseInEditorMenu(user, 'Task settings');
    await user.press(await screen.findByRole('switch', { name }));

    expect(screen.getByRole('switch', { name })).not.toBeChecked();
    await waitFor(() => expect(taskApi.tasks[0]).toMatchObject({ announcesResuming: false }));
  });

  it('turns off the start of a step under "Announce" on the page of the step, and saves it', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const user = userEvent.setup();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    await openStep(user, 'Pack gym bag');
    expect(await screen.findByText('"Pack gym bag"')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Announce' })).toBeOnTheScreen();
    await user.press(screen.getByRole('switch', { name: 'When it starts' }));

    expect(screen.getByRole('switch', { name: 'When it starts' })).not.toBeChecked();
    await waitFor(() =>
      expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ announcesStart: false })
    );
  });

  it('locks the switch on the settings page of a Done task', async () => {
    const name = 'Announce this task when it resumes';
    const taskApi = new TaskApiFake([{ ...toGymTask('ready'), status: 'done' }]);

    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a/settings');

    expect(await screen.findByRole('switch', { name })).toBeDisabled();
  });

  it('locks the switch of a Done step', async () => {
    const taskApi = new TaskApiFake([toGymTask('done')]);

    await openTasks(
      createAppClientsFake({ taskApi }),
      '/tasks/a/steps/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'
    );

    expect(await screen.findByRole('switch', { name: 'When it starts' })).toBeDisabled();
  });

  it('leaves "Routine settings" out of the menu of an archived routine', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const routine = { ...toRoutine('morning', 'Morning routine', [shower]), isArchived: true };
    const { clients } = createRoutineClients([routine], [shower]);
    const user = userEvent.setup();
    await openTasks(clients, '/routines/morning');

    await openEditorMenu(user);

    expect(await screen.findAllByRole('menuitem')).not.toHaveLength(0);
    expect(screen.queryByRole('menuitem', { name: 'Routine settings' })).toBeNull();
  });
});
