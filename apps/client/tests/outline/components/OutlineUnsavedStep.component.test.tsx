import { act, screen, userEvent, within } from '@testing-library/react-native';

import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import {
  createOutlineClients,
  getDialog,
  toLineNames,
} from '../../_fixtures/outline/outline-screen';
import { closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('outline of a step typed just before it opens', () => {
  it('waits for the save and then shows the typed step', async () => {
    const { clients } = createOutlineClients();
    await openTasks(clients, '/tasks/tabata');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Work');
    const name = await screen.findByLabelText('Step name');
    await user.type(name, ' now');
    await closeStep(user);
    await chooseInEditorMenu(user, 'Outline');

    await act(() => jest.advanceTimersByTimeAsync(3000));
    const dialog = getDialog();
    expect(
      await within(dialog).findByRole('button', { name: 'Work now, Step, 3 loops' })
    ).toBeOnTheScreen();
    expect(toLineNames(dialog)).toEqual(['Tabata, Task', 'Work now, Step, 3 loops', 'Rest, Step']);
  });
});
