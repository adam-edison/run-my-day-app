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
    expect(screen.getByText('Not saved. Fix the errors below.')).toBeOnTheScreen();
    expect(await screen.findByText('Leave without your unsaved changes?')).toBeOnTheScreen();
    expect(routineApi.savedRequests).toHaveLength(0);
  });

  it('stays open after Keep editing, saves the name typed again, and then leaves at once', async () => {
    const routine = toRoutine('morning', 'Morning routine', []);
    const { clients, routineApi } = createRoutineClients([routine], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.clear(await screen.findByDisplayValue('Morning routine'));
    await user.press(screen.getByRole('button', { name: 'Back to routines' }));
    expect(
      await screen.findByText('A field has an error, so your changes are not saved.')
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Keep editing' }));

    expect(screen.queryByText('Leave without your unsaved changes?')).toBeNull();
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('');

    await user.type(screen.getByLabelText('Name'), 'Early routine');
    await screen.findByText('All changes saved');
    await user.press(screen.getByRole('button', { name: 'Back to routines' }));

    expect(await screen.findByRole('link', { name: 'Early routine' })).toBeOnTheScreen();
    expect(routineApi.savedRequests.at(-1)?.name).toBe('Early routine');
  });

  it('keeps the last saved name after Leave without them', async () => {
    const routine = toRoutine('morning', 'Morning routine', []);
    const { clients, routineApi } = createRoutineClients([routine], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.clear(await screen.findByDisplayValue('Morning routine'));
    await user.press(screen.getByRole('button', { name: 'Back to routines' }));
    await user.press(await screen.findByRole('button', { name: 'Leave without them' }));

    expect(await screen.findByRole('link', { name: 'Morning routine' })).toBeOnTheScreen();
    expect(routineApi.savedRequests).toEqual([]);
  });

  it('says so when the routine cannot be found', async () => {
    const { clients } = createRoutineClients([], []);
    await openTasks(clients, '/routines/missing');

    expect(await screen.findByText('This routine could not be found.')).toBeOnTheScreen();
  });
});
