import { screen, userEvent, within } from '@testing-library/react-native';

import {
  homeId,
  toCategory,
  toTag,
  workId,
} from '../../../../../packages/core/tests/_fixtures/label/labels';
import { openWithLabels } from '../../_fixtures/label/label-screens';
import {
  createPlanClients,
  everyWeeks,
  planPath,
  toDueTask,
} from '../../_fixtures/task-view-plan/plan-page';
import { openTasks } from '../../_fixtures/task/task-routes';
import {
  chooseView,
  closeSheet,
  openFilters,
  openViews,
} from '../../_fixtures/task-view/view-tools';

describe('opening the plan of a view from the menu of the Tasks page', () => {
  it('offers Plan only for a view that you made, and goes back to that view', async () => {
    const user = userEvent.setup();
    const { clients } = createPlanClients([
      toDueTask(['Dust the shelves', 10], '2026-12-23', everyWeeks(1, 'wednesday')),
    ]);
    await openTasks(clients);

    for (const name of ['All tasks', 'Recently Added', 'Skipped', 'Archived']) {
      await chooseView(user, name);
      await user.press(screen.getByRole('button', { name: 'More' }));
      expect(screen.getByRole('menuitem', { name: /^Filter/ })).toBeOnTheScreen();
      expect(screen.queryByRole('menuitem', { name: 'Plan' })).toBeNull();
      await user.press(screen.getByRole('button', { name: 'More' }));
    }

    await chooseView(user, 'Cleaning');
    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(screen.getByRole('menuitem', { name: 'Plan' }));

    expect(screen).toHavePathname(planPath);
    expect(await screen.findByRole('link', { name: /^Dust the shelves/ })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Back' }));

    expect(screen).toHavePathname('/tasks');
    expect(screen.getByRole('button', { name: 'View, Cleaning, 1 task' })).toBeOnTheScreen();
    expect(screen.queryByRole('menuitem', { name: 'Plan' })).toBeNull();
  });

  it('does not offer Plan for a category or a tag', async () => {
    const { user } = await openWithLabels(
      {
        labels: [toCategory(workId, 'Work'), toTag(homeId, 'Home')],
        tasks: [toDueTask(['Pay rent', 5], '2026-12-23')],
      },
      '/tasks'
    );

    for (const name of ['Work', 'Home']) {
      await openViews(user);
      await user.press(await screen.findByRole('button', { name }));
      await user.press(screen.getByRole('button', { name: 'More' }));
      expect(screen.getByRole('menuitem', { name: /^Filter/ })).toBeOnTheScreen();
      expect(screen.queryByRole('menuitem', { name: 'Plan' })).toBeNull();
      await user.press(screen.getByRole('button', { name: 'More' }));
    }
  });

  it('forgets Undo of the Tasks page', async () => {
    const user = userEvent.setup();
    const { clients, taskApi } = createPlanClients([
      toDueTask(['Pay rent', 5], '2026-12-23', everyWeeks(1, 'wednesday')),
    ]);
    await openTasks(clients);
    await chooseView(user, 'Cleaning');
    const row = await screen.findByRole('link', { name: 'Pay rent, Today' });
    await user.longPress(row, { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'Tomorrow' }));
    expect(await screen.findByRole('button', { name: 'Undo' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(screen.getByRole('menuitem', { name: 'Plan' }));
    await user.press(await screen.findByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('link', { name: 'Pay rent, Tomorrow' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(taskApi.tasks[0]?.due?.date).toBe('2026-12-24');
  });

  it('plans with a filter that was changed just before', async () => {
    const user = userEvent.setup();
    const { clients } = createPlanClients([
      toDueTask(['Dust the shelves', 10], '2026-12-23'),
      toDueTask(['Pay rent', 5], '2026-12-23'),
    ]);
    await openTasks(clients);
    await chooseView(user, 'Cleaning');
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.type(within(filters).getByLabelText('Value'), 'dust');
    await closeSheet(user);

    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(screen.getByRole('menuitem', { name: 'Plan' }));

    expect(await screen.findByRole('link', { name: /^Dust the shelves/ })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Pay rent/ })).toBeNull();
  });
});
