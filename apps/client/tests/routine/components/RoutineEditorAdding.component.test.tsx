import { act, fireEvent, screen, userEvent, within } from '@testing-library/react-native';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { PendingTaskSaveApiFake } from '../../_fakes/task/pending-task-save-api.fake';
import { UnconfirmedTaskSaveApiFake } from '../../_fakes/task/unconfirmed-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import {
  createRoutineClients,
  openAddPicker,
  readEntryNames,
  toRoutine,
  toTask,
} from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';
import { withWebDocument } from '../../_fixtures/web-platform';

describe('adding tasks in the routine editor', () => {
  it('adds three new tasks in a row with Enter, and keeps the picker open with an empty field', async () => {
    const routine = toRoutine('morning', 'Morning routine', []);
    const { clients, taskApi } = createRoutineClients([routine], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const field = await openAddPicker(user);

    expect(field).toHaveProp('submitBehavior', 'submit');

    await user.type(field, 'Shower', { submitEditing: true, skipBlur: true });
    expect(await screen.findByText('Added "Shower".')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    await user.type(field, 'Pack gym bag', { submitEditing: true, skipBlur: true });
    expect(await screen.findByText('Added "Pack gym bag".')).toBeOnTheScreen();
    await user.type(field, 'Vitamins', { submitEditing: true, skipBlur: true });

    expect(await screen.findByText('Added "Vitamins".')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    expect(readEntryNames()).toEqual(['Shower', 'Pack gym bag', 'Vitamins']);
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Shower', 'Pack gym bag', 'Vitamins']);
  });

  it('keeps the text typed while a new task saves, and adds nothing for a second Enter on the web', async () => {
    await withWebDocument(async () => {
      const taskApi = new PendingTaskSaveApiFake();
      const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])], taskApi);
      await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/morning');
      const user = userEvent.setup();
      const field = await openAddPicker(user);
      const firstEnter = { nativeEvent: { key: 'Enter' }, preventDefault: jest.fn() };
      const secondEnter = { nativeEvent: { key: 'Enter' }, preventDefault: jest.fn() };

      await user.type(field, 'Stretch', { skipBlur: true });
      await act(() => fireEvent(field, 'keyPress', firstEnter));
      expect(screen.getByText('Adding task…')).toBeOnTheScreen();
      await user.type(field, 'Vita', { skipBlur: true });
      await act(() => fireEvent(field, 'keyPress', secondEnter));
      await act(() => taskApi.finishSave());

      expect(await screen.findByText('Added "Stretch".')).toBeOnTheScreen();
      expect(field).toHaveDisplayValue('Vita');
      expect(readEntryNames()).toEqual(['Stretch']);
      expect(firstEnter.preventDefault).toHaveBeenCalled();
      expect(taskApi.tasks.map(task => task.title)).toEqual(['Stretch']);
    });
  });

  it('adds a task and a routine with the arrow keys and Enter, and takes back one with each Undo', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const windDown = toRoutine('wind-down', 'Wind down', []);
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([windDown, morning], [shower]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const field = await openAddPicker(user);
    const down = { nativeEvent: { key: 'ArrowDown' }, preventDefault: jest.fn() };

    await user.type(field, 'Show', { skipBlur: true });
    await act(() => fireEvent(field, 'keyPress', down));
    await user.type(field, '', { submitEditing: true, skipBlur: true });
    await user.type(field, 'Wind', { skipBlur: true });
    await act(() => fireEvent(field, 'keyPress', down));
    await user.type(field, '', { submitEditing: true, skipBlur: true });

    expect(screen.getByText('Added "Wind down".')).toBeOnTheScreen();
    expect(readEntryNames()).toEqual(['Shower', 'Wind down']);

    await user.press(screen.getByRole('button', { name: 'Close' }));
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(readEntryNames()).toEqual(['Shower']);
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByText('Nothing in this routine yet.')).toBeOnTheScreen();
  });

  it('shows the refusal, and not that it was added, when Enter adds the open routine to itself', async () => {
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([morning], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();
    const field = await openAddPicker(user);
    const down = { nativeEvent: { key: 'ArrowDown' }, preventDefault: jest.fn() };

    await user.type(field, 'Morn', { skipBlur: true });
    await act(() => fireEvent(field, 'keyPress', down));
    await user.type(field, '', { submitEditing: true, skipBlur: true });

    expect(await screen.findByRole('alert')).toHaveTextContent('A routine cannot contain itself');
    expect(screen.getByLabelText('Task, routine, or view')).toBeOnTheScreen();
    expect(screen.queryByText(/^Added /)).toBeNull();
  });

  it('adds nothing on the web when Enter confirms an input method conversion or comes with Shift', async () => {
    await withWebDocument(async () => {
      const taskApi = new PendingTaskSaveApiFake();
      const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])], taskApi);
      await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/morning');
      const user = userEvent.setup();
      const field = await openAddPicker(user);
      const composingEnter = {
        nativeEvent: { key: 'Enter', isComposing: true },
        preventDefault: jest.fn(),
      };
      const shiftEnter = {
        nativeEvent: { key: 'Enter', shiftKey: true },
        preventDefault: jest.fn(),
      };

      await user.type(field, 'Stretch', { skipBlur: true });
      await act(() => fireEvent(field, 'keyPress', composingEnter));
      await act(() => fireEvent(field, 'keyPress', shiftEnter));

      expect(screen.queryByText('Adding task…')).not.toBeOnTheScreen();
      expect(composingEnter.preventDefault).not.toHaveBeenCalled();
      expect(shiftEnter.preventDefault).not.toHaveBeenCalled();
      expect(field).toHaveDisplayValue('Stretch');
      expect(taskApi.createSignals).toHaveLength(0);
    });
  });

  it('offers a routine that you just added with + from the editor, after you open the editor again', async () => {
    const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])]);
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake({ routineApi }), '/routines/morning');
      const user = userEvent.setup();
      await screen.findByDisplayValue('Morning routine');

      await user.press(screen.getByRole('button', { name: 'Add' }));
      await user.press(screen.getByRole('tab', { name: 'Routine' }));
      await user.type(screen.getByLabelText('Routine name'), 'Gym');
      await user.press(screen.getByRole('button', { name: 'Add routine' }));
      await screen.findByText('Added "Gym".');
      await user.press(screen.getByRole('button', { name: 'Close' }));
      await user.press(await screen.findByRole('link', { name: 'Morning routine' }));
      await screen.findByDisplayValue('Morning routine');
      await openAddPicker(user);

      const gym = await screen.findByRole('option', { name: 'Add Gym' });
      expect(within(gym).getByText('Routine, no tasks yet')).toBeOnTheScreen();
    });
  });

  it('says how to try again in the picker, and on the page after the picker closes, when the server does not confirm the new task', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Connection lost'));
    const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])], taskApi);
    await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Stretch', { submitEditing: true });

    expect(
      await screen.findByText('The server did not confirm the new task. Press Enter to try again.')
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Task, routine, or view')).toHaveDisplayValue('Stretch');
    expect(screen.queryByText(/^Added /)).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(
      screen.getByText(
        'The server did not confirm the new task. ' +
          'Press "Add a task, routine, or view", and then press Enter to try again.'
      )
    ).toBeOnTheScreen();
  });
});
