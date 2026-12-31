import { act, fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';

import {
  createRoutineClients,
  openAddPicker,
  readEntryNames,
  toRoutine,
  toTask,
} from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';
import { pressEscape, withWebDocument } from '../../_fixtures/web-platform';

describe('the picker of the routine editor', () => {
  it('lists every task and routine in groups before typing, with no highlight and no Create row', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const stretch = toTask('stretch', 'Stretch', [5]);
    const windDown = toRoutine('wind-down', 'Wind down', []);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([windDown, morning], [shower, stretch]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    const field = await openAddPicker(user);

    expect(field).toHaveDisplayValue('');
    expect(field).toHaveProp('placeholder', 'Search tasks, routines, and views');
    expect(screen.getByText('Add to Morning routine')).toBeOnTheScreen();
    const options = within(screen.getByLabelText('Matching tasks, routines, and views'));
    const tasks = within(options.getByLabelText('Tasks')).getAllByRole('option');
    const routines = within(options.getByLabelText('Routines')).getAllByRole('option');
    expect(tasks.map(option => option.props.accessibilityLabel)).toEqual([
      'Add Shower',
      'Add Stretch',
    ]);
    expect(routines.map(option => option.props.accessibilityLabel)).toEqual([
      'Add Wind down',
      'Add Morning routine',
    ]);
    expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(0);
    expect(screen.queryByRole('option', { name: /^Create/ })).toBeNull();
  });

  it('moves the highlight with the arrow keys, and Enter adds the highlighted task', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const showNotes = toTask('show-notes', 'Show notes', [5]);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients, taskApi } = createRoutineClients([morning], [shower, showNotes]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const field = await openAddPicker(user);
    const down = { nativeEvent: { key: 'ArrowDown' }, preventDefault: jest.fn() };
    const up = { nativeEvent: { key: 'ArrowUp' }, preventDefault: jest.fn() };
    await user.type(field, 'Show', { skipBlur: true });

    await act(() => fireEvent(field, 'keyPress', down));
    expect(screen.getByRole('option', { name: 'Add Shower' })).toBeSelected();
    expect(screen.getByRole('option', { name: 'Create "Show"' })).not.toBeSelected();

    await act(() => fireEvent(field, 'keyPress', down));
    expect(screen.getByRole('option', { name: 'Add Show notes' })).toBeSelected();

    await act(() => fireEvent(field, 'keyPress', up));
    await user.type(field, '', { submitEditing: true });

    expect(screen.getByText('Added "Shower".')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    expect(readEntryNames()).toEqual(['Shower']);
    expect(taskApi.tasks).toHaveLength(2);
  });

  it('clears the highlight with Up from the Create row, and Enter still creates the typed task', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const showNotes = toTask('show-notes', 'Show notes', [5]);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients, taskApi } = createRoutineClients([morning], [shower, showNotes]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const field = await openAddPicker(user);
    const down = { nativeEvent: { key: 'ArrowDown' }, preventDefault: jest.fn() };
    const up = { nativeEvent: { key: 'ArrowUp' }, preventDefault: jest.fn() };
    await user.type(field, 'Show', { skipBlur: true });

    await act(() => fireEvent(field, 'keyPress', up));
    expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(0);

    await act(() => fireEvent(field, 'keyPress', up));
    expect(screen.getByRole('option', { name: 'Add Show notes' })).toBeSelected();

    await act(() => fireEvent(field, 'keyPress', down));
    await user.type(field, '', { submitEditing: true });

    await waitFor(() => expect(readEntryNames()).toEqual(['Show']));
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Shower', 'Show notes', 'Show']);
  });

  it('reaches the last routine with Up before typing', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([morning], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const field = await openAddPicker(user);
    const up = { nativeEvent: { key: 'ArrowUp' }, preventDefault: jest.fn() };

    await act(() => fireEvent(field, 'keyPress', up));

    expect(screen.getByRole('option', { name: 'Add Morning routine' })).toBeSelected();
    expect(up.preventDefault).toHaveBeenCalled();
  });

  it('creates a second task with the same title when the Create row is pressed', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients, taskApi } = createRoutineClients([morning], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Shower');
    await user.press(screen.getByRole('option', { name: 'Create "Shower"' }));

    await waitFor(() => expect(readEntryNames()).toEqual(['Shower']));
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Shower', 'Shower']);
    await openAddPicker(user);
    expect(screen.getAllByRole('option', { name: 'Add Shower' })).toHaveLength(2);
  });

  it('adds a task and closes when its row is pressed', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([morning], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    await openAddPicker(user);

    await user.press(screen.getByRole('option', { name: 'Add Shower' }));

    await waitFor(() => expect(screen.queryByLabelText('Task, routine, or view')).toBeNull());
    expect(readEntryNames()).toEqual(['Shower']);
  });

  it('shows one refusal inside the open picker when the open routine is picked', async () => {
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients, routineApi } = createRoutineClients([morning], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    await openAddPicker(user);

    await user.press(screen.getByRole('option', { name: 'Add Morning routine' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A routine cannot contain itself');
    expect(screen.getByLabelText('Task, routine, or view')).toBeOnTheScreen();
    expect(routineApi.savedRequests).toEqual([]);
  });

  it('closes on Escape and drops the typed text', async () => {
    await withWebDocument(async () => {
      const shower = toTask('shower', 'Shower', [5]);
      const morning = toRoutine('morning', 'Morning routine', []);
      const { clients } = createRoutineClients([morning], [shower]);
      await openTasks(clients, '/routines/morning');
      const user = userEvent.setup();
      await user.type(await openAddPicker(user), 'Sho', { skipBlur: true });

      await pressEscape();

      expect(screen.queryByLabelText('Task, routine, or view')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Add a task, routine, or view' })
      ).toBeOnTheScreen();
      expect(await openAddPicker(user)).toHaveDisplayValue('');
    });
  });
});
