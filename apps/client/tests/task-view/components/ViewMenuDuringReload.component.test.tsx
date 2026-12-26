import { act, screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { HeldReloadTaskViewApiFake } from '../../_fakes/task-view/held-reload-task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import { openViews } from '../../_fixtures/task-view/view-tools';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const errandsId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const readingId = '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d';

describe('the views while they load again', () => {
  it('keeps the open menu of a view, takes its new name, and then shows the new name of another view', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask(milkId, 'Buy milk', 'ready')]);
    const taskViewApi = new HeldReloadTaskViewApiFake([
      toTaskView(errandsId, 'Errands'),
      toTaskView(readingId, 'Reading'),
    ]);
    const clients = createAppClientsFake({ taskApi, taskViewApi });
    await openTasks(clients);
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'More for Errands' }));
    await taskViewApi.renameTaskView({ id: readingId, name: 'Books' });

    await act(async () => clients.deviceData.notify('copyReplaced'));

    expect(screen.queryByText('Loading your views…')).toBeNull();
    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    await user.type(await screen.findByLabelText('Name'), ' today');
    expect(screen.getByLabelText('Name')).toHaveDisplayValue('Errands today');

    await act(async () => taskViewApi.answer());
    await user.press(screen.getByRole('button', { name: 'Save' }));

    const reloadedViews = await openViews(user);
    expect(within(reloadedViews).getByRole('button', { name: 'Errands today' })).toBeOnTheScreen();
    expect(within(reloadedViews).getByRole('button', { name: 'Books' })).toBeOnTheScreen();
    expect(within(reloadedViews).queryByRole('button', { name: 'Reading' })).toBeNull();
  });
});
