import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import {
  chooseView,
  closeSheet,
  openFilters,
  openSorts,
} from '../../_fixtures/task-view/view-tools';
import { withWebDocument } from '../../_fixtures/web-platform';

describe('the filters and sorts of the Tasks page', () => {
  it('counts them under the view name, hides the Done and Canceled switch while a filter is set, and says when nothing matches', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Reply to boss', 'ready'),
      toOneStepTask('b', 'Pay rent', 'ready'),
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    await screen.findByRole('link', { name: 'Pay rent' });
    const filters = within(await openFilters(user));
    await user.press(filters.getByRole('button', { name: 'Add filter' }));
    await user.type(filters.getByLabelText('Value'), 'reply');
    await closeSheet(user);

    expect(readTaskTitles()).toEqual(['Reply to boss']);

    await user.press(screen.getByRole('button', { name: 'More' }));

    expect(screen.queryByText('Show Done and Canceled tasks')).not.toBeOnTheScreen();

    await user.press(screen.getByRole('menuitem', { name: 'Filter, 1 filter' }));
    await user.clear(screen.getByLabelText('Value'));
    await user.type(screen.getByLabelText('Value'), 'nothing like this');
    await closeSheet(user);

    expect(screen.getByText('No tasks match.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: '1 filter' }));
    await user.press(screen.getByRole('button', { name: 'Clear' }));
    await closeSheet(user);
    await user.press(screen.getByRole('button', { name: 'More' }));

    const showSwitch = getOnlyHostElement(node => node.props.role === 'menuitemcheckbox');
    expect(showSwitch).toHaveAccessibleName('Show Done and Canceled tasks');
    expect(showSwitch.props.accessibilityState.checked).toBe(false);

    await user.press(screen.getByRole('menuitem', { name: 'Sort' }));
    await user.press(screen.getByRole('button', { name: 'Add sort' }));
    await closeSheet(user);

    expect(screen.getByRole('button', { name: '1 sort' })).toBeOnTheScreen();
  });

  it('puts the first filter of a saved view back with Reset', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Reply to boss', 'ready'),
      toOneStepTask('b', 'Pay rent', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        ...toTaskView('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Replies'),
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            { type: 'condition', property: 'title', operator: 'contains', value: 'reply' },
          ],
        },
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Replies');
    await user.press(screen.getByRole('button', { name: '1 filter' }));
    await user.clear(screen.getByLabelText('Value'));
    await user.type(screen.getByLabelText('Value'), 'pay');
    await closeSheet(user);

    expect(readTaskTitles()).toEqual(['Pay rent']);

    await user.press(screen.getByRole('button', { name: 'Reset' }));

    expect(readTaskTitles()).toEqual(['Reply to boss']);
  });

  it('keeps the name of a new view when a press outside closes the Save view window', async () => {
    await withWebDocument(async () => {
      const user = userEvent.setup();
      const taskApi = new TaskApiFake([
        toOneStepTask('a', 'Reply to boss', 'ready'),
        toOneStepTask('b', 'Pay rent', 'ready'),
      ]);
      await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
      await screen.findByRole('link', { name: 'Pay rent' });
      await user.press(within(await openSorts(user)).getByRole('button', { name: 'Add sort' }));
      await closeSheet(user);
      await user.press(screen.getByRole('button', { name: 'Save view' }));
      await user.type(await screen.findByLabelText('Name'), 'By name');

      await user.press(getOnlyHostElement(node => node.props.tabIndex === -1));

      expect(screen.queryByLabelText('Name')).not.toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: 'Save view' }));

      expect(await screen.findByLabelText('Name')).toHaveDisplayValue('By name');

      await user.press(screen.getByRole('button', { name: 'Save' }));

      expect(
        await screen.findByRole('button', { name: 'View, By name, 2 tasks' })
      ).toBeOnTheScreen();
    });
  });
});
