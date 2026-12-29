import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { goBackFromAddWindow, openAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';

describe('long task list', () => {
  it('draws only a window of the rows when the user has 3,000 tasks', async () => {
    const tasks = Array.from({ length: 3000 }, (_, index) =>
      toOneStepTask(`${index + 1}`, `Task ${index + 1}`, 'ready')
    );
    const clients = createAppClientsFake({ taskApi: new TaskApiFake(tasks) });

    await openTasks(clients);

    const list = await screen.findByLabelText('Tasks');
    const rows = within(list).getAllByRole('link');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(40);
  });

  it('keeps what is typed in the add window, and finds one of 3,000 tasks by its title', async () => {
    const user = userEvent.setup();
    const tasks = Array.from({ length: 3000 }, (_, index) =>
      toOneStepTask(`${index + 1}`, `Task ${index + 1}`, 'ready')
    );
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake(tasks) }));
    await screen.findByRole('link', { name: 'Task 1' });
    const title = await openAddWindow(user);
    await user.type(title, 'Buy milk now');

    expect(title).toHaveDisplayValue('Buy milk now');

    await goBackFromAddWindow();
    await user.press(screen.getByRole('button', { name: 'Search tasks' }));
    await user.type(screen.getByLabelText('Search tasks'), '2999');

    expect(readTaskTitles()).toEqual(['Task 2999']);
  }, 20_000);
});
