import { screen, userEvent } from '@testing-library/react-native';

import { openTasks } from '../../_fixtures/task/task-routes';
import { createRoutineClients, toRoutine } from '../../_fixtures/routine/routine-editor';

describe('routine editor name and missing routine', () => {
  it('does not save a blank name and asks before leaving without it', async () => {
    const routine = toRoutine('morning', 'Morning routine', []);
    const { clients, routineApi } = createRoutineClients([routine], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.clear(await screen.findByDisplayValue('Morning routine'));
    await user.press(screen.getByRole('button', { name: 'Back to routines' }));

    expect(screen.getByText('Enter a name.')).toBeOnTheScreen();
    expect(screen.getByText('Not saved. Fix the errors below to save.')).toBeOnTheScreen();
    expect(await screen.findByText('Leave without your unsaved changes?')).toBeOnTheScreen();
    expect(routineApi.savedRequests).toHaveLength(0);
  });

  it('says so when the routine cannot be found', async () => {
    const { clients } = createRoutineClients([], []);
    await openTasks(clients, '/routines/missing');

    expect(await screen.findByText('This routine could not be found.')).toBeOnTheScreen();
  });
});
