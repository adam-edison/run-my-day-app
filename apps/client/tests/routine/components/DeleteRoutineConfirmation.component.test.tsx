import { screen, userEvent, within } from '@testing-library/react-native';

import { FailingRoutineDeleteApiFake } from '../../_fakes/routine/failing-routine-delete-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('routine deletion in the routine editor', () => {
  it('keeps the routine on Cancel and deletes it only when confirmed', async () => {
    const wipe = toTask('wipe', 'Wipe counter', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', [wipe]);
    const { clients, routineApi } = createRoutineClients([cleaning], [wipe]);
    await openTasks(clients, '/routines');
    const user = userEvent.setup();

    await user.press(await screen.findByLabelText('Cleaning routine'));
    await user.press(await screen.findByRole('button', { name: 'Delete routine' }));

    expect(screen.getByText('Delete this routine?')).toBeOnTheScreen();
    expect(routineApi.deletedRequests).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Delete this routine?')).toBeNull();
    expect(screen.getByDisplayValue('Cleaning routine')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete routine' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No routines yet.')).toBeOnTheScreen();
    expect(routineApi.deletedRequests).toEqual([{ id: 'cleaning' }]);
  });

  it('removes the deleted routine from the routine that holds it', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [shower, cleaning]);
    const { clients } = createRoutineClients([cleaning, morning], [shower]);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Delete routine' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));
    await user.press(await screen.findByLabelText('Morning routine'));

    const list = await screen.findByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Shower')).toBeOnTheScreen();
    expect(within(list).queryByText('Cleaning routine')).toBeNull();
  });

  it('keeps the routine on screen and explains how to check it after an unconfirmed delete', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const taskApi = new TaskApiFake([]);
    const routineApi = new FailingRoutineDeleteApiFake([cleaning], taskApi);
    await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/cleaning');
    const user = userEvent.setup();

    await screen.findByDisplayValue('Cleaning routine');
    await user.press(screen.getByRole('button', { name: 'Delete routine' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not confirm the deletion. See whether your routine list still has it.'
    );
    expect(screen.getByDisplayValue('Cleaning routine')).toBeOnTheScreen();
    expect(routineApi.deletedRequests).toEqual([{ id: 'cleaning' }]);
  });
});
