import { act, fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { openTasks } from '../../_fixtures/task/task-routes';
import {
  createRoutineClients,
  openAddPicker,
  toRoutine,
  toSavedEntryIds,
  toTask,
} from '../../_fixtures/routine/routine-editor';

describe('routine editor', () => {
  it('opens a routine from the list and shows its name, summary, and tasks in order', async () => {
    const shower = toTask('shower', 'Shower', [10, 5]);
    const vitamins = toTask('vitamins', 'Vitamins', [1]);
    const routine = toRoutine('morning', 'Morning routine', [shower, vitamins]);
    const { clients } = createRoutineClients([routine], [shower, vitamins]);
    await openTasks(clients, '/routines');
    const user = userEvent.setup();

    await user.press(await screen.findByLabelText('Morning routine'));

    expect(await screen.findByDisplayValue('Morning routine')).toBeOnTheScreen();
    expect(screen.getByText('2 tasks · 3 steps · 16 min')).toBeOnTheScreen();
    const list = screen.getByLabelText('Tasks and routines in this routine');
    const texts = within(list)
      .getAllByText(/./)
      .map(text => text.props.children);
    expect(texts).toEqual(['Shower', '2 steps · 15 min', 'Vitamins', '1 step · 1 min']);
    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
  });

  it('keeps a task archived from the task editor in the routine when it shows again, without saving', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const vitaminsStep = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Take vitamins',
      estimateSeconds: 60,
      loopCount: 1,
      waitForDone: false,
      status: 'ready' as const,
      timeSpentSeconds: null,
    };
    const vitamins = { ...toTask('vitamins', 'Vitamins', []), steps: [vitaminsStep] };
    const routine = toRoutine('morning', 'Morning routine', [shower, vitamins]);
    const { clients, routineApi } = createRoutineClients([routine], [shower, vitamins]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Vitamins' }));
    await user.press(await screen.findByRole('button', { name: 'Archive task' }));
    await user.press(await screen.findByRole('button', { name: 'Archive' }));
    await screen.findByRole('button', { name: 'Status, Archived' });
    await screen.findByText('All changes saved');
    await user.press(screen.getByRole('button', { name: 'Back' }));

    const list = await screen.findByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Shower')).toBeOnTheScreen();
    expect(within(list).getByText('Vitamins')).toBeOnTheScreen();
    expect(routineApi.savedRequests).toEqual([]);
  });

  it('moves a task down with the screen reader action on its handle and saves the new order', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const vitamins = toTask('vitamins', 'Vitamins', [1]);
    const routine = toRoutine('morning', 'Morning routine', [shower, vitamins]);
    const { clients, routineApi } = createRoutineClients([routine], [shower, vitamins]);
    await openTasks(clients, '/routines/morning');

    const handle = await screen.findByLabelText('Move Shower');
    await act(() =>
      fireEvent(handle, 'accessibilityAction', { nativeEvent: { actionName: 'moveDown' } })
    );

    expect(toSavedEntryIds(routineApi)).toEqual(['vitamins', 'shower']);
  });

  it('opens a task from the routine, renames it, and returns to the routine showing the new title', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const listedVitamins = toTask('vitamins', 'Vitamins', [1]);
    const vitaminsStep = {
      ...listedVitamins.steps[0]!,
      id: '5b0c8f2e-3d4a-4e6b-9c7d-1a2b3c4d5e6f',
    };
    const vitamins = { ...listedVitamins, steps: [vitaminsStep] };
    const routine = toRoutine('morning', 'Morning routine', [shower, vitamins]);
    const { clients, routineApi } = createRoutineClients([routine], [shower, vitamins]);
    jest.useFakeTimers();
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('link', { name: 'Vitamins' }));
    const titleField = await screen.findByDisplayValue('Vitamins');
    await user.clear(titleField);
    await user.type(titleField, 'Take vitamins');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Back' }));

    const list = await screen.findByLabelText('Tasks and routines in this routine');
    const texts = within(list)
      .getAllByText(/./)
      .map(text => text.props.children);
    expect(texts).toEqual(['Shower', '1 step · 10 min', 'Take vitamins', '1 step · 1 min']);
    expect(routineApi.savedRequests).toEqual([]);
  });

  it('shows a pressed task as selected, then closes the picker and lists the task in the routine', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const packBag = toTask('pack-bag', 'Pack gym bag', [3, 2]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients, routineApi } = createRoutineClients([routine], [shower, packBag]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'gym');
    const matches = screen.getByLabelText('Matching tasks and routines');
    expect(within(matches).getByText('2 steps · 5 min')).toBeOnTheScreen();
    await user.press(within(matches).getByRole('option', { name: 'Add Pack gym bag' }));

    expect(screen.getByRole('option', { name: 'Add Pack gym bag' })).toBeSelected();
    await waitFor(() => expect(screen.queryByLabelText('Task or routine')).toBeNull());
    const list = screen.getByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Pack gym bag')).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(toSavedEntryIds(routineApi)).toEqual(['shower', 'pack-bag']);
    expect(screen.getByRole('button', { name: 'Add a task or routine' })).toBeOnTheScreen();
  });

  it('creates a new task from the typed title when Enter is pressed and adds it', async () => {
    const routine = toRoutine('morning', 'Morning routine', []);
    const { clients, routineApi, taskApi } = createRoutineClients([routine], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    expect(await screen.findByText('No tasks or routines yet.')).toBeOnTheScreen();

    await user.type(await openAddPicker(user), 'Stretch', { submitEditing: true });

    const list = await screen.findByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Stretch')).toBeOnTheScreen();
    const created = taskApi.tasks.map(task => task.title);
    expect(created).toEqual(['Stretch']);
    expect(toSavedEntryIds(routineApi)).toEqual([taskApi.tasks[0]?.id]);
    expect(screen.getByText('1 task · 1 step · 5 min')).toBeOnTheScreen();
  });

  it('highlights the Create task row first, so Enter creates a new task even when one has the typed title', async () => {
    const stretch = toTask('stretch', 'Stretch', [5]);
    const routine = toRoutine('morning', 'Morning routine', []);
    const { clients, routineApi, taskApi } = createRoutineClients([routine], [stretch]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Stretch');
    const options = within(screen.getByLabelText('Matching tasks and routines')).getAllByRole(
      'option'
    );

    expect(options.map(option => option.props.accessibilityLabel)).toEqual([
      'Create task “Stretch”',
      'Add Stretch',
    ]);
    expect(options.map(option => option.props.accessibilityState?.selected)).toEqual([true, false]);

    await user.type(screen.getByLabelText('Task or routine'), '', { submitEditing: true });

    await waitFor(() =>
      expect(taskApi.tasks.map(task => task.title)).toEqual(['Stretch', 'Stretch'])
    );
    expect(toSavedEntryIds(routineApi)).toEqual([taskApi.tasks[1]?.id]);
  });

  it('titles the picker "Add to this routine" while the routine name is blank', async () => {
    const routine = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([routine], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.clear(await screen.findByDisplayValue('Morning routine'));
    await openAddPicker(user);

    expect(screen.getByText('Add to this routine')).toBeOnTheScreen();
  });

  it('asks for a title when Enter is pressed in an empty task field', async () => {
    const routine = toRoutine('morning', 'Morning routine', []);
    const { clients, taskApi } = createRoutineClients([routine], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), ' ', { submitEditing: true });

    expect(screen.getByText('Enter a title.')).toBeOnTheScreen();
    expect(taskApi.createSignals).toHaveLength(0);
  });

  it('removes the selected tasks in Select mode', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const packBag = toTask('pack-bag', 'Pack gym bag', [5]);
    const vitamins = toTask('vitamins', 'Vitamins', [1]);
    const tasks = [shower, packBag, vitamins];
    const routine = toRoutine('morning', 'Morning routine', tasks);
    const { clients, routineApi } = createRoutineClients([routine], tasks);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Select tasks and routines' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Pack gym bag' }));
    expect(screen.getByText('1 selected')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Remove from routine' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));

    expect(toSavedEntryIds(routineApi)).toEqual(['shower', 'vitamins']);
    expect(screen.getByRole('button', { name: 'Select tasks and routines' })).toBeOnTheScreen();
  });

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
