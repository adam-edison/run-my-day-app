import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { closeSheet, openFilters, openSorts } from '../../_fixtures/task-view/view-tools';

describe('task view picker on a phone', () => {
  it('opens the views from the title on a phone and closes them after a choice', async () => {
    await withPhoneScreen(async () => {
      const user = userEvent.setup();
      const emptyFilter = { type: 'group' as const, match: 'all' as const, conditions: [] };
      const taskApi = new TaskApiFake([toOneStepTask('a', 'Buy milk', 'ready')]);
      const taskViewApi = new TaskViewApiFake([
        {
          id: 'v1',
          createdAt: '2026-12-01T15:00:00.000Z',
          name: 'Email',
          manualOrder: [],
          limit: null,
          filter: emptyFilter,
          sorts: [],
        },
      ]);

      await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
      expect(screen.queryByLabelText('Views')).toBeNull();
      await user.press(await screen.findByRole('button', { name: 'View, All tasks, 1 task' }));
      const dialog = screen.getByLabelText('Choose a view');
      await user.press(await within(dialog).findByRole('button', { name: 'Email' }));

      expect(screen.queryByLabelText('Choose a view')).toBeNull();
      expect(screen.getByRole('button', { name: 'View, Email, 1 task' })).toBeOnTheScreen();
    });
  });

  it('shows no views yet, then saves two views with the same name, and tells them apart', async () => {
    await withPhoneScreen(async () => {
      const user = userEvent.setup();
      const taskApi = new TaskApiFake([
        toOneStepTask('a', 'Reply to boss', 'ready'),
        toOneStepTask('b', 'Pay rent', 'ready'),
      ]);
      await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
      await user.press(await screen.findByRole('button', { name: 'View, All tasks, 2 tasks' }));
      const picker = within(screen.getByLabelText('Choose a view'));

      expect(picker.getByText('No views yet.')).toBeOnTheScreen();

      await user.press(picker.getByRole('button', { name: 'Close' }));

      expect(screen.queryByLabelText('Choose a view')).not.toBeOnTheScreen();

      const filters = within(await openFilters(user));
      await user.press(filters.getByRole('button', { name: 'Add filter' }));
      await user.type(filters.getByLabelText('Value'), 'reply');
      await closeSheet(user);
      await user.press(screen.getByRole('button', { name: 'Save view' }));
      await user.type(await screen.findByLabelText('Name'), 'Errands');
      await user.press(screen.getByRole('button', { name: 'Save' }));
      await user.press(await screen.findByRole('button', { name: 'View, Errands, 1 task' }));
      await user.press(screen.getByRole('button', { name: 'All tasks' }));
      await user.press(within(await openSorts(user)).getByRole('button', { name: 'Add sort' }));
      await closeSheet(user);
      await user.press(screen.getByRole('button', { name: 'Save view' }));
      await user.type(await screen.findByLabelText('Name'), 'Errands');
      await user.press(screen.getByRole('button', { name: 'Save' }));
      await user.press(await screen.findByRole('button', { name: 'View, Errands, 2 tasks' }));
      const errands = screen.getAllByRole('button', { name: 'Errands' });

      expect(errands).toHaveLength(2);
      expect(within(errands[0]!).getByText('1')).toBeOnTheScreen();
      expect(within(errands[1]!).getByText('2')).toBeOnTheScreen();
      expect(errands.map(view => view.props['aria-pressed'])).toEqual([false, true]);

      await user.press(errands[0]!);

      expect(readTaskTitles()).toEqual(['Reply to boss']);

      await user.press(screen.getByRole('button', { name: 'View, Errands, 1 task' }));
      await user.press(screen.getAllByRole('button', { name: 'Errands' })[1]!);

      expect(readTaskTitles()).toEqual(['Pay rent', 'Reply to boss']);
    });
  });
});
