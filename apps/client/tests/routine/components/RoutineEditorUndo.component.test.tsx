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

describe('undo and redo in the routine editor', () => {
  it('archives the new task Stretch on Undo and restores it on Redo, with the entry leaving and coming back', async () => {
    const shower = toTask('shower', 'Shower', [10]);
    const routine = toRoutine('morning', 'Morning routine', [shower]);
    const { clients, taskApi } = createRoutineClients([routine], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const list = await screen.findByLabelText('Tasks and routines in this routine');

    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();

    await user.type(await openAddPicker(user), 'Stretch', {
      submitEditing: true,
      skipBlur: true,
    });
    expect(await within(list).findByText('Stretch')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(within(list).queryByText('Stretch')).not.toBeOnTheScreen();
    await screen.findByText('All changes saved');
    expect(taskApi.tasks.find(task => task.title === 'Stretch')?.status).toBe('archived');

    await user.press(screen.getByRole('button', { name: 'Redo' }));

    expect(await within(list).findByText('Stretch')).toBeOnTheScreen();
    await screen.findByText('All changes saved');
    expect(taskApi.tasks.find(task => task.title === 'Stretch')?.status).toBe('ready');
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('puts two removed entries back unselected from the selection bar, and removes them again', async () => {
    const makeBed = toTask('make-bed', 'Make bed', [5]);
    const shower = toTask('shower', 'Shower', [5]);
    const vitamins = toTask('vitamins', 'Vitamins', [5]);
    const tasks = [makeBed, shower, vitamins];
    const routine = toRoutine('morning', 'Morning routine', tasks);
    const { clients } = createRoutineClients([routine], tasks);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    await chooseInEditorMenu(user, 'Select');
    const bar = within(screen.getByLabelText('Selected tasks and routines'));

    await user.press(screen.getByRole('checkbox', { name: 'Select Shower' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Vitamins' }));
    await user.press(bar.getByRole('button', { name: 'Remove from routine' }));
    expect(screen.queryByRole('checkbox', { name: 'Select Shower' })).toBeNull();

    await user.press(bar.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('checkbox', { name: 'Select Shower' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Select Vitamins' })).not.toBeChecked();
    expect(bar.getByText('0 selected')).toBeOnTheScreen();

    await user.press(bar.getByRole('button', { name: 'Redo' }));
    expect(screen.queryByRole('checkbox', { name: 'Select Shower' })).toBeNull();
    expect(bar.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('takes back an existing task and an included routine one by one', async () => {
    const makeBed = toTask('make-bed', 'Make bed', [5]);
    const floss = toTask('floss', 'Floss', [5]);
    const evening = toRoutine('evening', 'Evening routine', []);
    const routine = toRoutine('morning', 'Morning', [makeBed]);
    const { clients, taskApi } = createRoutineClients([evening, routine], [makeBed, floss]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await openAddPicker(user);
    await user.press(screen.getByRole('option', { name: 'Add Floss' }));
    await waitFor(() => expect(screen.queryByLabelText('Task or routine')).toBeNull());
    await openAddPicker(user);
    await user.press(screen.getByRole('option', { name: 'Add Evening routine' }));
    await waitFor(() => expect(readEntryNames()).toEqual(['Make bed', 'Floss', 'Evening routine']));

    const undo = screen.getByRole('button', { name: 'Undo' });
    await user.press(undo);
    expect(readEntryNames()).toEqual(['Make bed', 'Floss']);
    await user.press(undo);
    expect(readEntryNames()).toEqual(['Make bed']);

    expect(undo).toBeDisabled();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.tasks.find(task => task.title === 'Floss')?.status).toBe('ready');
  });

  it('takes back a typed name and two moves one by one', async () => {
    const makeBed = toTask('make-bed', 'Make bed', [5]);
    const shower = toTask('shower', 'Shower', [5]);
    const evening = toRoutine('evening', 'Evening routine', []);
    const routine = toRoutine('morning', 'Morning', [makeBed, shower, evening]);
    const { clients } = createRoutineClients([evening, routine], [makeBed, shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const moveUp = { nativeEvent: { actionName: 'moveUp' } };

    const handle = await screen.findByLabelText('Move Evening routine');
    await act(() => fireEvent(handle, 'accessibilityAction', moveUp));
    await act(() => fireEvent(handle, 'accessibilityAction', moveUp));
    await user.type(screen.getByLabelText('Name'), ' routine');
    expect(readEntryNames()).toEqual(['Evening routine', 'Make bed', 'Shower']);

    const undo = screen.getByRole('button', { name: 'Undo' });
    await user.press(undo);
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('Morning');
    await user.press(undo);
    expect(readEntryNames()).toEqual(['Make bed', 'Evening routine', 'Shower']);
    await user.press(undo);
    expect(readEntryNames()).toEqual(['Make bed', 'Shower', 'Evening routine']);

    expect(undo).toBeDisabled();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
  });
});
