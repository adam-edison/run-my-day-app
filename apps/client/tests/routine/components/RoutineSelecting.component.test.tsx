import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import {
  createRoutineClients,
  openAddPicker,
  readEntryNames,
  toRoutine,
  toTask,
} from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('selecting in the routine editor', () => {
  it('hides the add button while selecting, and adds a match after Done', async () => {
    const shower = toTask('shower', 'Shower', [5]);
    const vitamins = toTask('vitamins', 'Vitamins', [1]);
    const morning = toRoutine('morning', 'Morning routine', [shower]);
    const { clients } = createRoutineClients([morning], [shower, vitamins]);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await chooseInEditorMenu(user, 'Select');
    expect(screen.getByText('0 selected')).toBeOnTheScreen();
    await user.press(screen.getByRole('checkbox', { name: 'Select Shower' }));

    expect(screen.queryByRole('button', { name: 'Add a task, routine, or view' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByText('1 selected')).toBeNull();
    await user.type(await openAddPicker(user), 'Vit');
    await user.press(screen.getByRole('option', { name: 'Add Vitamins' }));

    await waitFor(() => expect(readEntryNames()).toEqual(['Shower', 'Vitamins']));
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(screen.queryByRole('checkbox', { name: 'Select Shower' })).toBeNull();
  });

  it('offers no Select in the menu of a routine without entries', async () => {
    const morning = toRoutine('morning', 'Morning routine', []);
    const { clients } = createRoutineClients([morning], []);
    await openTasks(clients, '/routines/morning');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'More' }));

    const items = screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel);
    expect(items).toEqual(['Outline', 'Archive routine', 'Routine settings']);
  });
});
