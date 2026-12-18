import { screen, userEvent, within } from '@testing-library/react-native';

import {
  createRoutineClients,
  openAddPicker,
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
});
