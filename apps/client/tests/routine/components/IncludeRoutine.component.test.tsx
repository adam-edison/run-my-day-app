import { screen, userEvent, within } from '@testing-library/react-native';

import { openTasks } from '../../_fixtures/task/task-routes';
import {
  createRoutineClients,
  toRoutine,
  toSavedEntryIds,
  toTask,
} from '../../_fixtures/routine/routine-editor';

describe('routines inside routines in the routine editor', () => {
  it('offers another routine in the matches, adds it as an included routine, and saves it', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const wipe = toTask('wipe', 'Wipe counter', [5]);
    const sweep = toTask('sweep', 'Sweep floor', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', [wipe, sweep]);
    const morning = toRoutine('morning', 'Morning routine', [shower]);
    const { clients, routineApi } = createRoutineClients(
      [cleaning, morning],
      [shower, wipe, sweep]
    );
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Task title'), 'routine');
    const matches = screen.getByLabelText('Matching tasks and routines');
    const option = within(matches).getByRole('option', { name: 'Add Cleaning routine' });

    expect(within(option).getByText('Routine · 2 tasks · 2 steps · 10 min')).toBeOnTheScreen();
    expect(within(matches).queryByRole('option', { name: 'Add Morning routine' })).toBeNull();

    await user.press(option);

    const list = screen.getByLabelText('Tasks in this routine');
    expect(
      within(list).getByText('Included routine · 2 tasks · 2 steps · 10 min')
    ).toBeOnTheScreen();
    expect(screen.getByText('3 tasks · 3 steps · 15 min')).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(toSavedEntryIds(routineApi)).toEqual(['shower', 'cleaning']);
  });

  it('does not offer a routine that already contains the open routine', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const evening = toRoutine('evening', 'Evening routine', []);
    const { clients } = createRoutineClients([cleaning, morning, evening], []);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Task title'), 'routine');

    const matches = screen.getByLabelText('Matching tasks and routines');
    expect(within(matches).getAllByRole('option')).toHaveLength(1);
    expect(within(matches).getByRole('option', { name: 'Add Evening routine' })).toBeOnTheScreen();
  });

  it('shows the routines that lead back when the server refuses a routine that contains itself', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const weekday = toRoutine('weekday', 'Weekday routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const { clients, routineApi } = createRoutineClients([cleaning, weekday, morning], []);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Task title'), 'Weekday');
    const elsewhere = {
      id: 'weekday',
      name: 'Weekday routine',
      entries: [{ routineId: 'morning' }],
    };
    await routineApi.saveRoutine(elsewhere, new AbortController().signal);

    await user.press(screen.getByRole('option', { name: 'Add Weekday routine' }));

    expect(
      await screen.findByText(
        'Cleaning routine would contain itself: Cleaning routine → Weekday routine → ' +
          'Morning routine → Cleaning routine.'
      )
    ).toBeOnTheScreen();
    const list = screen.getByLabelText('Tasks in this routine');
    expect(within(list).getByText('Weekday routine')).toBeOnTheScreen();
  });
});
