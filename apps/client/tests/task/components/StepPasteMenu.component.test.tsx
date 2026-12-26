import { screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the dialog that pastes copied steps', () => {
  it('names the first and the last selected step, and pastes nothing when Close or a press outside closes it', async () => {
    const taskApi = new TaskApiFake([toTabataTask(false)]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Work');
    await chooseInEditorMenu(user, 'Select steps');
    await user.press(screen.getByRole('checkbox', { name: 'Select Work' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Rest' }));
    await user.press(screen.getByRole('button', { name: 'Copy' }));

    await user.press(screen.getByRole('button', { name: 'Paste' }));

    expect(screen.getByRole('button', { name: 'Paste before Work' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Paste after Rest' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Paste at the end' })).toBeEnabled();
    expect(screen.getAllByRole('button', { name: /^Paste (before|after|at)/ })).toHaveLength(3);

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('button', { name: 'Paste at the end' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Paste' }));
    await user.press(
      getOnlyHostElement(
        node =>
          node.props.tabIndex === -1 &&
          node.parent?.queryAll(({ props }) => props.role === 'dialog').length === 1
      )
    );

    expect(screen.queryByRole('button', { name: 'Paste at the end' })).toBeNull();
    expect(taskApi.tasks[0]?.steps.map(step => step.title)).toEqual(['Work', 'Rest', 'Set break']);
    expect(taskApi.savedRequests).toEqual([]);
  });
});
