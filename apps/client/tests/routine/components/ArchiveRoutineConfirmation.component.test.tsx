import { screen, userEvent, within } from '@testing-library/react-native';

import { FailingRoutineArchiveApiFake } from '../../_fakes/routine/failing-routine-archive-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('archiving a routine in the routine editor', () => {
  it('keeps the routine on Cancel, archives it when confirmed with the editor still open, and restores it', async () => {
    const wipe = toTask('wipe', 'Wipe counter', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', [wipe]);
    const { clients, routineApi } = createRoutineClients([cleaning], [wipe]);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();

    await screen.findByDisplayValue('Cleaning routine');
    await user.press(screen.getByRole('button', { name: 'Archive routine' }));

    expect(screen.getByText('Archive this routine?')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Archive this routine?')).toBeNull();
    expect(routineApi.archiveRequests).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Archive routine' }));
    await user.press(screen.getByRole('button', { name: 'Archive' }));

    expect(await screen.findByRole('button', { name: 'Restore routine' })).toBeOnTheScreen();
    expect(screen.queryByText('Archive this routine?')).toBeNull();
    expect(screen.getByDisplayValue('Cleaning routine')).toBeOnTheScreen();
    expect(routineApi.archiveRequests).toEqual([{ id: 'cleaning', isArchived: true }]);

    await user.press(screen.getByRole('button', { name: 'Restore routine' }));

    expect(await screen.findByRole('button', { name: 'Archive routine' })).toBeOnTheScreen();
    expect(routineApi.archiveRequests).toEqual([
      { id: 'cleaning', isArchived: true },
      { id: 'cleaning', isArchived: false },
    ]);
  });

  it('greys out the name and entries of an archived routine until it is restored', async () => {
    const wipe = toTask('wipe', 'Wipe counter', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', [wipe]);
    const { clients } = createRoutineClients([cleaning], [wipe]);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Archive routine' }));
    await user.press(screen.getByRole('button', { name: 'Archive' }));
    await screen.findByRole('button', { name: 'Restore routine' });

    expect(screen.getByRole('button', { name: 'Restore routine' })).toBeEnabled();
    expect(screen.getByLabelText('Name')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Select tasks and routines' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Add a task or routine' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Restore routine' }));
    await screen.findByRole('button', { name: 'Archive routine' });

    expect(screen.getByLabelText('Name')).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Select tasks and routines' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Add a task or routine' })).toBeEnabled();
  });

  it('keeps the archived routine in the routine that holds it', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [shower, cleaning]);
    const { clients } = createRoutineClients([cleaning, morning], [shower]);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Archive routine' }));
    await user.press(screen.getByRole('button', { name: 'Archive' }));
    await screen.findByRole('button', { name: 'Restore routine' });
    await user.press(screen.getByRole('button', { name: 'Back to routines' }));
    await user.press(await screen.findByLabelText('Morning routine, 10 min'));

    const list = await screen.findByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Shower')).toBeOnTheScreen();
    expect(within(list).getByText('Cleaning routine')).toBeOnTheScreen();
  });

  it('keeps the routine on screen and explains how to check it after an unconfirmed archive', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const taskApi = new TaskApiFake([]);
    const routineApi = new FailingRoutineArchiveApiFake([cleaning], taskApi);
    await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/cleaning');
    const user = userEvent.setup();

    await screen.findByDisplayValue('Cleaning routine');
    await user.press(screen.getByRole('button', { name: 'Archive routine' }));
    await user.press(screen.getByRole('button', { name: 'Archive' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not confirm the archive. Open the routine again to check.'
    );
    expect(screen.getByDisplayValue('Cleaning routine')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Archive routine' })).toBeOnTheScreen();
    expect(routineApi.archiveRequests).toEqual([{ id: 'cleaning', isArchived: true }]);
  });
});
