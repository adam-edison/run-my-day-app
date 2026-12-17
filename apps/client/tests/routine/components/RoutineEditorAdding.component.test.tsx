import { act, fireEvent, screen, userEvent, within } from '@testing-library/react-native';

import { RoutineApiFake } from '../../_fakes/routine/routine-api.fake';
import { PendingTaskSaveApiFake } from '../../_fakes/task/pending-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('adding tasks in the routine editor', () => {
  it('adds two tasks in a row with Enter, keeps the field open during the save, and keeps what was typed during it', async () => {
    const taskApi = new PendingTaskSaveApiFake();
    const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])], taskApi);
    await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/morning');
    const user = userEvent.setup();
    const field = await screen.findByLabelText('Task or routine');

    expect(field).toHaveProp('submitBehavior', 'submit');

    await user.type(field, 'Stretch', { submitEditing: true, skipBlur: true });

    expect(await screen.findByText('Adding task…')).toBeOnTheScreen();
    expect(field).toBeEnabled();

    await user.type(field, 'Vit', { skipBlur: true });

    expect(field).toHaveDisplayValue('StretchVit');

    await act(() => taskApi.finishSave());

    const list = await screen.findByLabelText('Tasks and routines in this routine');
    expect(within(list).getByText('Stretch')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('Vit');

    await user.type(field, 'amins', { submitEditing: true, skipBlur: true });

    expect(await within(list).findByText('Vitamins')).toBeOnTheScreen();
    expect(field).toHaveDisplayValue('');
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Stretch', 'Vitamins']);
  });

  it('ignores Enter during a save on the web, and stops the browser from leaving the field', async () => {
    await withWebPlatform(async () => {
      const taskApi = new PendingTaskSaveApiFake();
      const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])], taskApi);
      await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/morning');
      const user = userEvent.setup();
      const field = await screen.findByLabelText('Task or routine');
      const firstEnter = { nativeEvent: { key: 'Enter' }, preventDefault: jest.fn() };
      const secondEnter = { nativeEvent: { key: 'Enter' }, preventDefault: jest.fn() };

      await user.type(field, 'Stretch', { skipBlur: true });
      await act(() => fireEvent(field, 'keyPress', firstEnter));

      expect(await screen.findByText('Adding task…')).toBeOnTheScreen();
      expect(firstEnter.preventDefault).toHaveBeenCalled();

      await act(() => fireEvent(field, 'keyPress', secondEnter));
      await act(() => taskApi.finishSave());

      const list = await screen.findByLabelText('Tasks and routines in this routine');
      expect(within(list).getAllByText('Stretch')).toHaveLength(1);
      expect(secondEnter.preventDefault).toHaveBeenCalled();
      expect(taskApi.tasks.map(task => task.title)).toEqual(['Stretch']);
    });
  });

  it('adds nothing on the web when Enter confirms an input method conversion or comes with Shift', async () => {
    await withWebPlatform(async () => {
      const taskApi = new PendingTaskSaveApiFake();
      const routineApi = new RoutineApiFake([toRoutine('morning', 'Morning routine', [])], taskApi);
      await openTasks(createAppClientsFake({ taskApi, routineApi }), '/routines/morning');
      const user = userEvent.setup();
      const field = await screen.findByLabelText('Task or routine');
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
});
