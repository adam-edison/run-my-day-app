import { screen, userEvent, within } from '@testing-library/react-native';

import {
  createPlanClients,
  everyWeeks,
  planPath,
  readPlanLinks,
  toDueTask,
} from '../../_fixtures/task-view-plan/plan-page';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the plan of a view', () => {
  it('opens Month for tasks that repeat every 2 weeks, with today chosen, and shows the day that you press', async () => {
    const user = userEvent.setup();
    const { clients } = createPlanClients([
      toDueTask(['Mop the floor', 15], '2026-12-21', everyWeeks(2, 'monday')),
      toDueTask(['Wash the windows', 45], '2026-12-30', everyWeeks(2, 'wednesday')),
      toDueTask(['Sort the closet', 45], null),
    ]);

    await openTasks(clients, planPath);

    expect(
      await screen.findByRole('heading', { name: 'Dec 21 2026 to Jan 24 2027' })
    ).toBeOnTheScreen();
    expect(screen.getByText('Tasks › Cleaning')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Wednesday, Dec 30, 45 min' })).toHaveTextContent(
      '3045 m'
    );
    expect(screen.getByRole('radio', { name: 'Month' })).toBeChecked();
    expect(screen.getByRole('heading', { name: 'Wednesday, Dec 23 · 15 min' })).toBeOnTheScreen();
    expect(await readPlanLinks()).toEqual(['Mop the floor, 15 min', 'Sort the closet, 45 min']);
    expect(screen.getByRole('heading', { name: 'Any day' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Wednesday, Dec 30, 45 min' }));

    expect(screen.getByRole('heading', { name: 'Wednesday, Dec 30 · 45 min' })).toBeOnTheScreen();
    expect(await readPlanLinks()).toEqual(['Wash the windows, 45 min', 'Sort the closet, 45 min']);

    await user.press(screen.getByRole('button', { name: 'Thursday, Dec 31, no tasks' }));

    expect(screen.getByRole('heading', { name: 'Thursday, Dec 31' })).toBeOnTheScreen();
    expect(screen.getByText('No tasks')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tuesday, Dec 22, no tasks' })).toBeDisabled();
  });

  it('shows a week of days, moves by 7 days, and never moves before today', async () => {
    const user = userEvent.setup();
    const { clients } = createPlanClients([
      toDueTask(['Dust the shelves', 10], '2026-12-23', everyWeeks(1, 'wednesday')),
      toDueTask(['Vacuum', 20], '2026-12-25', everyWeeks(1, 'friday')),
    ]);

    await openTasks(clients, planPath);

    expect(
      await screen.findByRole('heading', { name: 'Dec 23 2026 to Dec 29 2026' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Week' })).toBeChecked();
    expect(screen.getByLabelText('Today 23')).toHaveTextContent('Today 2310 minDust the shelves');
    expect(screen.getByLabelText('Thu 24')).toHaveTextContent('Thu 24No tasks');
    expect(screen.getByLabelText('Fri 25')).toHaveTextContent('Fri 2520 minVacuum');
    expect(screen.getByRole('button', { name: 'Previous 7 days' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Next 7 days' }));

    expect(screen.getByRole('heading', { name: 'Dec 30 2026 to Jan 5 2027' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Fri 1')).toHaveTextContent('Fri 120 minVacuum');

    await user.press(screen.getByRole('button', { name: 'Previous 7 days' }));

    expect(screen.getByRole('heading', { name: 'Dec 23 2026 to Dec 29 2026' })).toBeOnTheScreen();
  });

  it('shows 12 months, and lists each task of the month that you press once with how many times it comes up and its total time', async () => {
    const user = userEvent.setup();
    const { clients } = createPlanClients([
      toDueTask(['Vacuum', 20], '2026-12-25', everyWeeks(1, 'friday')),
      toDueTask(['Clean the oven', 40], '2027-02-10'),
    ]);
    await openTasks(clients, planPath);

    await user.press(await screen.findByRole('radio', { name: 'Year' }));

    expect(screen.getByRole('heading', { name: 'Dec 2026 to Nov 2027' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'December 2026 · 20 min' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'February 2027, 2 h' }));

    expect(await readPlanLinks()).toEqual([
      'Vacuum, 4 times, 20 min each, 1 h 20 min',
      'Clean the oven, 1 time, 40 min',
    ]);

    await user.press(screen.getByRole('button', { name: 'Next 12 months' }));

    expect(screen.getByRole('heading', { name: 'Dec 2027 to Nov 2028' })).toBeOnTheScreen();
  });

  it('opens a task, and goes back to the same days and the same chosen day', async () => {
    const user = userEvent.setup();
    const { clients } = createPlanClients([
      toDueTask(['Wash the windows', 45], '2027-02-03', everyWeeks(2, 'wednesday')),
    ]);
    await openTasks(clients, planPath);
    await user.press(await screen.findByRole('button', { name: 'Next 5 weeks' }));
    await user.press(screen.getByRole('button', { name: 'Wednesday, Feb 17, 45 min' }));

    await user.press(screen.getByRole('link', { name: 'Wash the windows, 45 min' }));

    expect(screen).toHavePathname('/tasks/Wash the windows');

    await user.press(await screen.findByRole('button', { name: 'Back to the plan' }));

    expect(screen).toHavePathname(planPath);
    expect(screen.getByRole('heading', { name: 'Jan 25 2027 to Feb 28 2027' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Wednesday, Feb 17 · 45 min' })).toBeOnTheScreen();
  });

  it('shows Month without a task to plan', async () => {
    const { clients } = createPlanClients([]);

    await openTasks(clients, planPath);

    expect(await screen.findByRole('radio', { name: 'Month' })).toBeChecked();
    const list = within(screen.getByLabelText('Planned tasks'));
    expect(list.getByText('No tasks')).toBeOnTheScreen();
    expect(screen.queryByRole('heading', { name: 'Any day' })).toBeNull();
  });
});
