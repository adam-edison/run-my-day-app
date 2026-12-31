import { screen, userEvent } from '@testing-library/react-native';

import { BlockApiFake } from '../../_fakes/block/block-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toBlock } from '../../_fixtures/block/block-pages';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import { openViewMenu } from '../../_fixtures/task-view/view-tools';

describe('deleting a task view that blocks use', () => {
  it('names the blocks before it deletes the view, and leaves out archived blocks', async () => {
    const entries = [{ id: 'entry', taskViewId: 'errands' }];
    const blockApi = new BlockApiFake([
      toBlock('Morning', { entries }),
      toBlock('Focus', { entries }),
      toBlock('Evening'),
      toBlock('Old block', { entries, isArchived: true }),
    ]);
    const taskViewApi = new TaskViewApiFake([toTaskView('errands', 'Errands')]);
    const taskApi = new TaskApiFake([toOneStepTask('milk', 'Buy milk', 'ready')]);
    await openTasks(createAppClientsFake({ blockApi, taskApi, taskViewApi }));
    const user = userEvent.setup();

    await openViewMenu(user, 'Errands');
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));

    expect(await screen.findByLabelText('Delete this view?')).toBeOnTheScreen();
    expect(
      screen.getByText('This also takes the view out of the blocks Focus and Morning.')
    ).toBeOnTheScreen();
  });

  it('keeps the view and its place in the block on Cancel', async () => {
    const entries = [{ id: 'entry', taskViewId: 'errands' }];
    const blockApi = new BlockApiFake([toBlock('Morning', { entries })]);
    const taskViewApi = new TaskViewApiFake([toTaskView('errands', 'Errands')]);
    const taskApi = new TaskApiFake([toOneStepTask('milk', 'Buy milk', 'ready')]);
    await openTasks(createAppClientsFake({ blockApi, taskApi, taskViewApi }));
    const user = userEvent.setup();
    await openViewMenu(user, 'Errands');
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));

    await user.press(await screen.findByRole('button', { name: 'Cancel' }));

    expect(await taskViewApi.listTaskViews()).toHaveLength(1);
    expect(blockApi.savedBlocks[0]?.entries).toEqual(entries);
  });
});
