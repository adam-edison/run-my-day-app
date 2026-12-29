import { screen, userEvent } from '@testing-library/react-native';

import {
  createRoutineClients,
  openAddPicker,
  readEntryNames,
  removeEntry,
  toRoutine,
} from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

const refusal = 'An included routine cannot include another routine';

describe('a routine inside an included routine', () => {
  it('refuses a routine in a routine that another one includes, until it is removed', async () => {
    const user = userEvent.setup();
    const kitchen = toRoutine('kitchen', 'Kitchen routine', []);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const { clients, routineApi } = createRoutineClients([kitchen, cleaning, morning], []);
    await openTasks(clients, '/routines/cleaning');

    await user.type(await openAddPicker(user), 'Kitchen');
    await user.press(screen.getByRole('option', { name: 'Add Kitchen routine' }));

    expect(await screen.findByText(refusal)).toBeOnTheScreen();
    expect(readEntryNames()).toEqual(['Kitchen routine']);
    expect(screen.queryByText('All changes saved')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close' }));
    await removeEntry(user, 'Kitchen routine');

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.queryByText(refusal)).not.toBeOnTheScreen();
    expect(screen.getByText('Nothing in this routine yet.')).toBeOnTheScreen();
    expect(await routineApi.getRoutine({ id: 'cleaning' })).toMatchObject({
      routine: { entries: [] },
    });
  });

  it('refuses a routine that includes another one, until it is removed', async () => {
    const user = userEvent.setup();
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const day = toRoutine('day', 'Day routine', []);
    const { clients, routineApi } = createRoutineClients([cleaning, morning, day], []);
    await openTasks(clients, '/routines/day');

    await user.type(await openAddPicker(user), 'Morning');
    await user.press(screen.getByRole('option', { name: 'Add Morning routine' }));

    expect(await screen.findByText(refusal)).toBeOnTheScreen();
    expect(readEntryNames()).toEqual(['Morning routine']);
    expect(screen.queryByText('All changes saved')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Close' }));
    await removeEntry(user, 'Morning routine');

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.queryByText(refusal)).not.toBeOnTheScreen();
    expect(screen.getByText('Nothing in this routine yet.')).toBeOnTheScreen();
    expect(await routineApi.getRoutine({ id: 'day' })).toMatchObject({ routine: { entries: [] } });
  });
});
