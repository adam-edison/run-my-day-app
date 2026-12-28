import { act, screen, within } from '@testing-library/react-native';

import {
  gardenId,
  homeId,
  toCategory,
  toTag,
  workId,
} from '../../../../../packages/core/tests/_fixtures/label/labels';
import {
  chooseLabelAction,
  openWithLabels,
  sendChanges,
} from '../../_fixtures/label/label-screens';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { moveRow } from '../../_fixtures/form/move-row';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { closeSheet, openFilters, openViews } from '../../_fixtures/task-view/view-tools';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const bankId = '7f0e8d2a-0f5c-4c65-8f4a-2c3b6b9c1e33';
const rentId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';

const labels = [
  toCategory(workId, 'Work'),
  toTag(homeId, 'Home'),
  toTag(gardenId, 'Garden', { parentId: homeId }),
];

const tasks = [
  { ...toOneStepTask(milkId, 'Buy milk', 'ready'), tagIds: [homeId] },
  { ...toOneStepTask(bankId, 'Water plants', 'ready'), tagIds: [gardenId] },
  { ...toOneStepTask(rentId, 'Pay rent', 'ready'), categoryId: workId },
];

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('views by category and tag', () => {
  it('shows the tasks of a tag and of its nested tags after a press in the drawer', async () => {
    const { user } = await openWithLabels({ labels, tasks }, '/tasks');

    await openViews(user);
    await user.press(await screen.findByRole('button', { name: 'Home' }));

    expect(await screen.findByRole('button', { name: 'View, Home, 2 tasks' })).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Buy milk', 'Water plants']);

    await openAddWindow(user);
    expect(screen.getByRole('button', { name: 'Tags, Home' })).toBeOnTheScreen();
  });

  it('shows the tasks of a category after a press in the drawer', async () => {
    const { user } = await openWithLabels({ labels, tasks }, '/tasks');

    await openViews(user);
    await user.press(await screen.findByRole('button', { name: 'Work' }));

    expect(await screen.findByRole('button', { name: 'View, Work, 1 task' })).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Pay rent']);
  });

  it('shows only the name of a task in its row, without its tags', async () => {
    await openWithLabels({ labels, tasks }, '/tasks');

    const row = await screen.findByRole('link', { name: 'Buy milk' });

    expect(within(row).getAllByText(/\S/)).toHaveLength(1);
    expect(within(row).getByText('Buy milk')).toBeOnTheScreen();
  });

  it('renames and moves a tag in the drawer', async () => {
    const { user, server } = await openWithLabels({ labels, tasks }, '/tasks');
    await openViews(user);
    await screen.findByLabelText('Move Garden');

    await moveRow('Garden', 'moveOut');
    await chooseLabelAction(user, 'Garden', 'Edit');
    await user.type(await screen.findByLabelText('Name'), ' beds', { submitEditing: true });
    await sendChanges();

    expect(server.labelApi.labels).toMatchObject([
      { name: 'Work' },
      { name: 'Home' },
      { name: 'Garden beds', parentId: null },
    ]);
  });

  it('shows all tasks after the tag of the open view is deleted in the drawer', async () => {
    const { user } = await openWithLabels({ labels, tasks }, '/tasks');
    await openViews(user);
    await user.press(await screen.findByRole('button', { name: 'Garden' }));
    await screen.findByRole('button', { name: 'View, Garden, 1 task' });

    await openViews(user);
    await chooseLabelAction(user, 'Garden', 'Delete');
    await user.press(await screen.findByRole('button', { name: 'Delete' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('button', { name: 'View, All tasks, 3 tasks' })).toBeOnTheScreen();
    expect(readTaskTitles()).toHaveLength(3);
  });

  it('has no button to collapse the categories in their filter, also when tags are nested', async () => {
    const { user } = await openWithLabels({ labels, tasks }, '/tasks');
    await screen.findByRole('link', { name: 'Pay rent' });

    const filters = within(await openFilters(user));
    await user.press(filters.getByRole('button', { name: 'Add filter' }));
    await user.press(filters.getByRole('button', { name: 'Field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Category' }));
    await user.press(filters.getByRole('button', { name: 'Add Category' }));

    expect(await screen.findByRole('checkbox', { name: 'Work' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Collapse all tags' })).toBeNull();
  });

  it('lists the categories of a filter as text, and removes one in the list of categories', async () => {
    const { user } = await openWithLabels({ labels, tasks }, '/tasks');
    await screen.findByRole('link', { name: 'Pay rent' });

    const filters = within(await openFilters(user));
    await user.press(filters.getByRole('button', { name: 'Add filter' }));
    await user.press(filters.getByRole('button', { name: 'Field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Category' }));
    await user.press(filters.getByRole('button', { name: 'Add Category' }));
    await user.press(await screen.findByRole('checkbox', { name: 'Work' }));
    await user.press(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);

    expect(within(filters.getByLabelText('Chosen categories')).getByText('Work')).toBeOnTheScreen();
    expect(filters.queryByRole('button', { name: 'Work' })).toBeNull();

    await user.press(filters.getByRole('button', { name: 'Add Category' }));
    await user.press(await screen.findByRole('button', { name: 'Remove Work' }));
    await user.press(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);

    expect(filters.queryByLabelText('Chosen categories')).toBeNull();
  });

  it('filters by tags with "is any of", and then "is empty"', async () => {
    const { user } = await openWithLabels({ labels, tasks }, '/tasks');
    await screen.findByRole('link', { name: 'Pay rent' });

    const filters = within(await openFilters(user));
    await user.press(filters.getByRole('button', { name: 'Add filter' }));
    await user.press(filters.getByRole('button', { name: 'Field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Tags' }));
    await user.press(filters.getByRole('button', { name: 'Add Tags' }));
    await user.press(await screen.findByRole('checkbox', { name: 'Home' }));
    await user.press(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);
    await closeSheet(user);
    await sendChanges();

    expect(readTaskTitles()).toEqual(['Buy milk', 'Water plants']);

    const again = within(await openFilters(user));
    await user.press(again.getByRole('button', { name: 'Condition, is any of' }));
    await user.press(screen.getByRole('menuitem', { name: 'is empty' }));
    await closeSheet(user);
    await sendChanges();

    expect(readTaskTitles()).toEqual(['Pay rent']);
  });
});
