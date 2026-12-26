import { act, fireEvent, screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { PendingTaskSaveApiFake } from '../../_fakes/task/pending-task-save-api.fake';
import { UnconfirmedTaskSaveApiFake } from '../../_fakes/task/unconfirmed-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openAddPicker, toRoutine } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';
import { withWebDocument } from '../../_fixtures/web-platform';

describe('adding tasks in the routine editor', () => {
  it('creates a task with Enter, closes the picker during the save, and lists the task once it is saved', async () => {
    const taskApi = new PendingTaskSaveApiFake();
    const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])], taskApi);
    await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/morning');
    const user = userEvent.setup();
    const field = await openAddPicker(user);

    expect(field).toHaveProp('submitBehavior', 'submit');

    await user.type(field, 'Stretch', { submitEditing: true, skipBlur: true });

    expect(screen.getByRole('option', { name: 'Create "Stretch"' })).toBeSelected();
    await waitFor(() => expect(screen.queryByLabelText('Task or routine')).toBeNull());
    expect(screen.getByText('Adding task…')).toBeOnTheScreen();

    await act(() => taskApi.finishSave());

    const list = await screen.findByLabelText('Tasks and routines in this routine');
    expect(await within(list).findByText('Stretch')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add a task or routine' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Stretch']);
  });

  it('makes the field read-only on the web while the pick shows, so a second Enter adds nothing', async () => {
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

      expect(field).toBeDisabled();

      await act(() => fireEvent(field, 'keyPress', secondEnter));

      await waitFor(() => expect(screen.queryByLabelText('Task or routine')).toBeNull());
      await act(() => taskApi.finishSave());

      const list = await screen.findByLabelText('Tasks and routines in this routine');
      expect(await within(list).findByText('Stretch')).toBeOnTheScreen();
      expect(within(list).getAllByText('Stretch')).toHaveLength(1);
      expect(firstEnter.preventDefault).toHaveBeenCalled();
      expect(taskApi.tasks.map(task => task.title)).toEqual(['Stretch']);
    });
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

  it('offers a routine that was just added with + from the open editor', async () => {
    const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])]);
    await withPhoneScreen(async () => {
      await openTasks(createAppClientsFake({ routineApi }), '/routines/morning');
      const user = userEvent.setup();
      await screen.findByDisplayValue('Morning routine');

      await user.press(screen.getByRole('button', { name: 'Add' }));
      await user.press(screen.getByRole('tab', { name: 'Routine' }));
      await user.type(screen.getByLabelText('Routine name'), 'Gym', { submitEditing: true });
      await waitFor(() => expect(screen.queryByLabelText('Routine name')).toBeNull());
      await openAddPicker(user);

      const gym = await screen.findByRole('option', { name: 'Add Gym' });
      expect(within(gym).getByText('Routine, no tasks yet')).toBeOnTheScreen();
    });
  });

  it('says how to try again when the server does not confirm the new task', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Connection lost'));
    const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])], taskApi);
    await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/morning');
    const user = userEvent.setup();

    await user.type(await openAddPicker(user), 'Stretch', { submitEditing: true });

    expect(
      await screen.findByText(
        'The server did not confirm the new task. ' +
          'Press "Add a task or routine", and then press Enter to try again.'
      )
    ).toBeOnTheScreen();
  });
});
