import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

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
});
