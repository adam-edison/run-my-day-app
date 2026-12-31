import { screen } from '@testing-library/react-native';

import {
  homeId,
  toCategory,
  toTag,
  workId,
  workPlanningId,
} from '../../../../../packages/core/tests/_fixtures/label/labels';
import { openWithLabels, sendChanges } from '../../_fixtures/label/label-screens';
import { openAddWindow } from '../../_fixtures/task/add-window';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the category and the tags in the add form', () => {
  it('adds a task with the chosen category and tags, and starts the next task without them', async () => {
    const labels = [
      toCategory(workId, 'Work'),
      toTag(homeId, 'Home'),
      toTag(workPlanningId, 'Planning'),
    ];
    const { user, server } = await openWithLabels({ labels }, '/tasks');
    await screen.findByText('No tasks yet.');

    await user.type(await openAddWindow(user), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Category' }));
    await user.press(await screen.findByRole('radio', { name: 'Work' }));
    await user.press(screen.getByRole('button', { name: 'Tags' }));
    await user.press(await screen.findByRole('checkbox', { name: 'Home' }));
    await user.press(screen.getByRole('checkbox', { name: 'Planning' }));
    await user.press(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);

    expect(screen.getByRole('button', { name: 'Category, Work' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tags, Home, Planning' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    await sendChanges();
    expect(server.taskApi.tasks).toMatchObject([
      { title: 'Pay rent', categoryId: workId, tagIds: [homeId, workPlanningId] },
    ]);
    await openAddWindow(user);
    expect(screen.getByRole('button', { name: 'Category' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tags' })).toBeOnTheScreen();
  });

  it('drops the category with the rest of the form when the X closes the window', async () => {
    const { user } = await openWithLabels({ labels: [toCategory(workId, 'Work')] }, '/tasks');
    await screen.findByText('No tasks yet.');
    const title = await openAddWindow(user);
    await user.type(title, 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Category' }));
    await user.press(await screen.findByRole('radio', { name: 'Work' }));

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(await openAddWindow(user)).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Category' })).toBeOnTheScreen();
  });
});
