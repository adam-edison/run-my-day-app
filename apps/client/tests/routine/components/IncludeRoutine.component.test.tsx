import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { openTasks } from '../../_fixtures/task/task-routes';
import {
  createRoutineClients,
  openAddPicker,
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

    await user.type(await openAddPicker(user), 'routine');
    const matches = screen.getByLabelText('Matching tasks and routines');
    const option = within(matches).getByRole('option', { name: 'Add Cleaning routine' });

    expect(within(option).getByText('Routine, 2 tasks, 2 steps, 10 min')).toBeOnTheScreen();

    await user.press(option);

    const list = screen.getByLabelText('Tasks and routines in this routine');
    expect(
      await within(list).findByRole('link', { name: 'Cleaning routine, Included routine, 10 min' })
    ).toBeOnTheScreen();
    expect(screen.getByText('15 min')).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(toSavedEntryIds(routineApi)).toEqual(['shower', 'cleaning']);
  });

  it('leaves an archived task and an archived routine out of the matches', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const oldShower = { ...toTask('old-shower', 'Old shower', [5]), status: 'archived' as const };
    const oldCleaning = {
      ...toRoutine('old-cleaning', 'Old cleaning routine', []),
      isArchived: true,
      lastRunAt: null,
    };
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([oldCleaning, cleaning, morning], [shower, oldShower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'shower');
    const taskMatches = screen.getByLabelText('Matching tasks and routines');
    const taskOptions = within(taskMatches).getAllByRole('option');

    expect(taskOptions.map(option => option.props.accessibilityLabel)).toEqual([
      'Create "shower"',
      'Add Shower',
    ]);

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

  it('offers a routine that already contains the open routine, refuses it on its row without saving, and keeps the picker open', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const { clients, routineApi } = createRoutineClients([cleaning, morning], []);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Morning');
    await user.press(screen.getByRole('option', { name: 'Add Morning routine' }));

    expect(await screen.findByText('A routine cannot contain itself')).toBeOnTheScreen();
    const list = screen.getByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Morning routine')).toBeOnTheScreen();
    expect(screen.getByLabelText('Task or routine')).toBeOnTheScreen();
    expect(screen.getByText('Not saved. Fix the errors below to save.')).toBeOnTheScreen();
    expect(routineApi.savedRequests).toHaveLength(0);
  });

  it('closes the picker after a valid pick while an earlier refusal still shows', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const { clients } = createRoutineClients([cleaning, morning], [shower]);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Morning');
    await user.press(screen.getByRole('option', { name: 'Add Morning routine' }));
    expect(await screen.findByText('A routine cannot contain itself')).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Task or routine'), 'Shower');
    await user.press(screen.getByRole('option', { name: 'Add Shower' }));

    await waitFor(() => expect(screen.queryByLabelText('Task or routine')).toBeNull());
    const list = screen.getByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Shower')).toBeOnTheScreen();
    expect(screen.getByText('A routine cannot contain itself')).toBeOnTheScreen();
  });

  it('opens an included routine from its row, and names the outer routine on the back button', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [cleaning]);
    const { clients } = createRoutineClients([cleaning, morning], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.press(await screen.findByLabelText('Cleaning routine, Included routine, 0 min'));

    expect(await screen.findByDisplayValue('Cleaning routine')).toBeOnTheScreen();
    await user.press(await screen.findByRole('button', { name: 'Back to Morning routine' }));
    await waitFor(() => expect(screen.queryByDisplayValue('Cleaning routine')).toBeNull());
    expect(screen.getByDisplayValue('Morning routine')).toBeOnTheScreen();
  });

  it('shows the loop refusal when the server refuses a routine that another tab made lead back', async () => {
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const weekday = toRoutine('weekday', 'Weekday routine', []);
    const { clients, routineApi } = createRoutineClients([cleaning, weekday], []);
    await openTasks(clients, '/routines/cleaning');
    const user = userEvent.setup();
    await user.type(await openAddPicker(user), 'Weekday');
    const elsewhere = {
      id: 'weekday',
      name: 'Weekday routine',
      entries: [{ routineId: 'cleaning' }],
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
    const opener = screen.getByRole('button', { name: 'Add a task or routine' });
    expect(within(opener).getByText('Add a task or routine')).toBeOnTheScreen();
    await chooseInEditorMenu(user, 'Select');
    expect(screen.getByLabelText('Selected tasks and routines')).toBeOnTheScreen();
  });

  it('names tasks and routines in the empty text of a routine', async () => {
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([morning], []);
    await openTasks(clients, '/routines/morning');

    expect(await screen.findByText('No tasks or routines yet.')).toBeOnTheScreen();
  });
});
