import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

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

    await user.type(await screen.findByLabelText('Task or routine'), 'routine');
    const matches = screen.getByLabelText('Matching tasks and routines');
    const option = within(matches).getByRole('option', { name: 'Add Cleaning routine' });

    expect(within(option).getByText('Routine · 2 steps · 10 min')).toBeOnTheScreen();

    await user.press(option);

    const list = screen.getByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Included routine · 2 steps · 10 min')).toBeOnTheScreen();
    expect(screen.getByText('3 tasks · 3 steps · 15 min')).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(toSavedEntryIds(routineApi)).toEqual(['shower', 'cleaning']);
  });

  it('leaves an archived task and an archived routine out of the matches', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const oldShower = { ...toTask('old-shower', 'Old shower', [5]), status: 'archived' as const };
    const oldCleaning = {
      ...toRoutine('old-cleaning', 'Old cleaning routine', []),
      isArchived: true,
    };
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([oldCleaning, cleaning, morning], [shower, oldShower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Task or routine'), 'shower');
    const taskMatches = screen.getByLabelText('Matching tasks and routines');
    const taskOptions = within(taskMatches).getAllByRole('option');

    expect(taskOptions.map(option => option.props.accessibilityLabel)).toEqual(['Add Shower']);

    await user.clear(screen.getByLabelText('Task or routine'));
    await user.type(screen.getByLabelText('Task or routine'), 'cleaning');
    const routineMatches = screen.getByLabelText('Matching tasks and routines');

    expect(
      within(routineMatches).getByRole('option', { name: 'Add Cleaning routine' })
    ).toBeOnTheScreen();
    expect(
      within(routineMatches).queryByRole('option', { name: 'Add Old cleaning routine' })
    ).toBeNull();
  });

  it('offers a routine that already contains the open routine, and refuses it on its row without saving', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const { clients, routineApi } = createRoutineClients([cleaning, morning], []);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Task or routine'), 'Morning');
    await user.press(screen.getByRole('option', { name: 'Add Morning routine' }));

    const list = screen.getByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Morning routine')).toBeOnTheScreen();
    expect(screen.getByText('A routine cannot contain itself')).toBeOnTheScreen();
    expect(screen.getByText('Not saved. Fix the errors below to save.')).toBeOnTheScreen();
    expect(routineApi.savedRequests).toHaveLength(0);
  });

  it('opens an included routine from its row and returns to the outer routine with Back', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const { clients } = createRoutineClients([cleaning, morning], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.press(
      await screen.findByLabelText('Cleaning routine, Included routine · 0 steps · 0 min')
    );

    expect(await screen.findByDisplayValue('Cleaning routine')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back to routines' }));
    await waitFor(() => expect(screen.queryByDisplayValue('Cleaning routine')).toBeNull());
    expect(screen.getByDisplayValue('Morning routine')).toBeOnTheScreen();
  });

  it('shows the loop refusal when the server refuses a routine that another tab made lead back', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const weekday = toRoutine('weekday', 'Weekday routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const { clients, routineApi } = createRoutineClients([cleaning, weekday, morning], []);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Task or routine'), 'Weekday');
    const elsewhere = {
      id: 'weekday',
      name: 'Weekday routine',
      entries: [{ routineId: 'morning' }],
    };
    await routineApi.saveRoutine(elsewhere, new AbortController().signal);

    await user.press(screen.getByRole('option', { name: 'Add Weekday routine' }));

    expect(await screen.findByText('A routine cannot contain itself')).toBeOnTheScreen();
    const list = screen.getByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Weekday routine')).toBeOnTheScreen();
  });

  it('names tasks and routines in the labels of a routine with a task and an included routine', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [shower, cleaning]);
    const { clients } = createRoutineClients([cleaning, morning], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    const list = await screen.findByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Shower')).toBeOnTheScreen();
    expect(within(list).getByText('Cleaning routine')).toBeOnTheScreen();
    expect(screen.getByText('Tasks and routines')).toBeOnTheScreen();
    expect(screen.getByLabelText('Add a task or routine')).toBeOnTheScreen();
    const field = screen.getByLabelText('Task or routine');
    expect(field).toHaveProp('placeholder', 'Add a task or routine, press Enter');
    await user.press(screen.getByRole('button', { name: 'Select tasks and routines' }));
    expect(screen.getByLabelText('Selected tasks and routines')).toBeOnTheScreen();
  });

  it('names tasks and routines in the empty text of a routine', async () => {
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([morning], []);
    await openTasks(clients, '/routines/morning');

    expect(await screen.findByText('No tasks or routines yet.')).toBeOnTheScreen();
  });
});
