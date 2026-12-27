import { act, fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import {
  createRoutineClients,
  openAddPicker,
  readEntryNames,
  toRoutine,
  toTask,
} from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the entry rows of a routine', () => {
  it('numbers the rows again after an add, an undo, a redo, a move, and a removal', async () => {
    const wake = toTask('wake', 'Wake up', [5]);
    const water = toTask('water', 'Water plants', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [wake, water]);
    const { clients } = createRoutineClients([cleaning, morning], [wake, water]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const list = within(await screen.findByLabelText('Tasks and routines in this routine'));

    await openAddPicker(user);
    await user.press(screen.getByRole('option', { name: 'Add Cleaning routine' }));
    await waitFor(() =>
      expect(readEntryNames()).toEqual(['Wake up', 'Water plants', 'Cleaning routine'])
    );
    expect(list.getAllByText(/^\d$/).map(number => number.props.children)).toEqual([1, 2, 3]);

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(list.getAllByText(/^\d$/).map(number => number.props.children)).toEqual([1, 2]);
    await user.press(screen.getByRole('button', { name: 'Redo' }));
    expect(list.getAllByText(/^\d$/).map(number => number.props.children)).toEqual([1, 2, 3]);

    await act(() =>
      fireEvent(screen.getByLabelText('Move Cleaning routine'), 'accessibilityAction', {
        nativeEvent: { actionName: 'moveUp' },
      })
    );
    expect(readEntryNames()).toEqual(['Wake up', 'Cleaning routine', 'Water plants']);
    expect(list.getAllByText(/^\d$/).map(number => number.props.children)).toEqual([1, 2, 3]);

    await chooseInEditorMenu(user, 'Select');
    await user.press(screen.getByRole('checkbox', { name: 'Select Wake up' }));
    await user.press(screen.getByRole('button', { name: 'Remove from routine' }));
    expect(list.getAllByText(/^\d$/).map(number => number.props.children)).toEqual([1, 2]);
  });

  it('selects an entry with a press on its name, without opening it', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', []);
    const morning = toRoutine('morning', 'Morning routine', [shower, cleaning]);
    const { clients } = createRoutineClients([cleaning, morning], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await chooseInEditorMenu(user, 'Select');
    await user.press(screen.getByText('Shower'));
    await user.press(screen.getByText('Cleaning routine'));

    expect(screen.getByText('2 selected')).toBeOnTheScreen();
    expect(screen).toHavePathname('/routines/morning');

    await user.press(screen.getByText('Shower'));

    expect(screen.getByText('1 selected')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Select Cleaning routine' })).toBeChecked();
  });

  it('names a Done task, an archived task, and an archived routine by their status', async () => {
    const shower = { ...toTask('shower', 'Shower', [5]), status: 'done' as const };
    const oldPlan = { ...toTask('old-plan', 'Old plan', [5]), status: 'archived' as const };
    const cleaning = { ...toRoutine('cleaning', 'Cleaning routine', []), isArchived: true };
    const stretch = toTask('stretch', 'Stretch', [5]);
    const contents = [shower, oldPlan, cleaning, stretch];
    const morning = toRoutine('morning', 'Morning routine', contents);
    const { clients } = createRoutineClients([cleaning, morning], [shower, oldPlan, stretch]);

    await openTasks(clients, '/routines/morning');

    const list = within(await screen.findByLabelText('Tasks and routines in this routine'));
    const names = list.getAllByRole('link').map(link => link.props.accessibilityLabel);
    expect(names).toEqual([
      'Shower, Done, 5 min',
      'Old plan, Archived, 5 min',
      'Cleaning routine, Included routine, Archived, 0 min',
      'Stretch, 5 min',
    ]);
  });

  it('refuses a task that makes a routine around this one longer than 24 hours, until it is removed', async () => {
    const work = toTask('work', 'Long work', [1380]);
    const tidy = toTask('tidy', 'Tidy desk', [30]);
    const read = toTask('read', 'Read', [60]);
    const short = toRoutine('short', 'Short routine', [tidy]);
    const long = toRoutine('long', 'Long routine', [work, short]);
    const { clients, routineApi } = createRoutineClients([short, long], [work, tidy, read]);
    await openTasks(clients, '/routines/short');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Read');
    await user.press(screen.getByRole('option', { name: 'Add Read' }));

    expect(
      await screen.findByText('Long routine would be longer than 24 hours.')
    ).toBeOnTheScreen();
    expect(readEntryNames()).toEqual(['Tidy desk', 'Read']);
    expect(routineApi.savedRequests).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Close' }));
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.queryByText('Long routine would be longer than 24 hours.')).toBeNull();
    expect(readEntryNames()).toEqual(['Tidy desk']);
  });

  it('describes a matching routine by its tasks, steps, and length, and adds that length', async () => {
    const wipe = toTask('wipe', 'Wipe counter', [5]);
    const sweep = toTask('sweep', 'Sweep floor', [5]);
    const shower = toTask('shower', 'Shower', [5]);
    const cleaning = toRoutine('cleaning', 'Cleaning routine', [wipe, sweep]);
    const morning = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([cleaning, morning], [wipe, sweep, shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Cleaning');
    const option = screen.getByRole('option', { name: 'Add Cleaning routine' });
    expect(within(option).getByText('Routine, 2 tasks, 2 steps, 10 min')).toBeOnTheScreen();
    await user.press(option);

    expect(await screen.findByText('15 min')).toBeOnTheScreen();
    expect(readEntryNames()).toEqual(['Shower', 'Cleaning routine']);
  });
});
