import { act, screen, within } from '@testing-library/react-native';

import {
  gardenId,
  homeId,
  toCategory,
  toTag,
  workId,
  workPlanningId,
} from '../../../../../packages/core/tests/_fixtures/label/labels';
import { openWithLabels, sendChanges } from '../../_fixtures/label/label-screens';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the category and the tags of a task', () => {
  it('chooses a category, replaces it with another one, and removes it', async () => {
    const { user, server } = await openWithLabels(
      {
        labels: [toCategory(workId, 'Work'), toCategory(homeId, 'Home')],
        tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')],
      },
      `/tasks/${milkId}`
    );

    await user.press(await screen.findByRole('button', { name: 'Category, None' }));
    expect(screen.getByRole('radio', { name: 'No category' })).toBeChecked();
    await user.press(screen.getByRole('radio', { name: 'Work' }));
    await user.press(await screen.findByRole('button', { name: 'Category, Work' }));
    await user.press(screen.getByRole('radio', { name: 'Home' }));

    expect(await screen.findByRole('button', { name: 'Category, Home' })).toBeOnTheScreen();
    await sendChanges();
    expect(server.taskApi.tasks[0]?.categoryId).toBe(homeId);

    await user.press(screen.getByRole('button', { name: 'Category, Home' }));
    await user.press(screen.getByRole('radio', { name: 'No category' }));

    expect(await screen.findByRole('button', { name: 'Category, None' })).toBeOnTheScreen();
    await sendChanges();
    expect(server.taskApi.tasks[0]?.categoryId ?? null).toBeNull();
  });

  it('chooses two tags in the picker, and removes one with its Remove button', async () => {
    const { user, server } = await openWithLabels(
      {
        labels: [
          toTag(homeId, 'Home'),
          toTag(gardenId, 'Garden', { parentId: homeId }),
          toTag(workId, 'Work'),
        ],
        tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')],
      },
      `/tasks/${milkId}`
    );

    await user.press(await screen.findByRole('button', { name: 'Tags, None' }));
    await user.press(screen.getByRole('checkbox', { name: 'Work' }));
    await user.press(screen.getByRole('checkbox', { name: 'Garden' }));

    const chosen = within(await screen.findByLabelText('On this task'));
    expect(chosen.getByText('In Home')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Garden' })).toBeChecked();
    await user.press(chosen.getByRole('button', { name: 'Remove Work' }));
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(await screen.findByRole('button', { name: 'Tags, Garden' })).toBeOnTheScreen();
    await sendChanges();
    expect(server.taskApi.tasks[0]?.tagIds).toEqual([gardenId]);
  });

  it('creates a tag from the search text, and puts it on the task', async () => {
    const { user, server } = await openWithLabels(
      { labels: [toTag(homeId, 'Home')], tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')] },
      `/tasks/${milkId}`
    );

    await user.press(await screen.findByRole('button', { name: 'Tags, None' }));
    await user.type(screen.getByLabelText('Search tags'), 'home');
    expect(screen.queryByRole('button', { name: 'Create "home"' })).toBeNull();
    await user.clear(screen.getByLabelText('Search tags'));
    await user.type(screen.getByLabelText('Search tags'), 'Shop');
    await user.press(screen.getByRole('button', { name: 'Create "Shop"' }));
    await user.press(await screen.findByRole('button', { name: 'Close' }));

    expect(await screen.findByRole('button', { name: 'Tags, Shop' })).toBeOnTheScreen();
    await sendChanges();
    const shop = server.labelApi.labels.find(({ name }) => name === 'Shop');
    expect(shop).toMatchObject({ kind: 'tag', parentId: null });
    expect(server.taskApi.tasks[0]?.tagIds).toEqual([shop?.id]);
  });

  it('creates two tags in a row, with an empty search field after each one', async () => {
    const { user } = await openWithLabels(
      { labels: [], tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')] },
      `/tasks/${milkId}`
    );
    await user.press(await screen.findByRole('button', { name: 'Tags, None' }));
    const search = screen.getByLabelText('Search tags');

    await user.type(search, 'Garden');
    await user.press(screen.getByRole('button', { name: 'Create "Garden"' }));
    await screen.findByRole('checkbox', { name: 'Garden' });
    expect(search).toHaveDisplayValue('');
    await user.type(search, 'Shop');
    await user.press(screen.getByRole('button', { name: 'Create "Shop"' }));

    expect(await screen.findByRole('checkbox', { name: 'Shop' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Garden' })).toBeChecked();
    expect(search).toHaveDisplayValue('');
  });

  it('undoes and redoes a change of the category', async () => {
    const { user } = await openWithLabels(
      {
        labels: [toCategory(workId, 'Work')],
        tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')],
      },
      `/tasks/${milkId}`
    );
    await user.press(await screen.findByRole('button', { name: 'Category, None' }));
    await user.press(screen.getByRole('radio', { name: 'Work' }));
    await screen.findByRole('button', { name: 'Category, Work' });
    await sendChanges();

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByRole('button', { name: 'Category, None' })).toBeOnTheScreen();
    await sendChanges();

    await user.press(screen.getByRole('button', { name: 'Redo' }));
    expect(await screen.findByRole('button', { name: 'Category, Work' })).toBeOnTheScreen();
  });

  it.each(['done', 'canceled', 'archived'] as const)(
    'shows them, and cannot change them, while the task is %s',
    async status => {
      const task = toOneStepTask(milkId, 'Buy milk', status);
      await openWithLabels(
        {
          labels: [toCategory(workId, 'Work'), toTag(homeId, 'Errands')],
          tasks: [{ ...task, categoryId: workId, tagIds: [homeId] }],
        },
        `/tasks/${milkId}`
      );

      expect(await screen.findByText('Work')).toBeOnTheScreen();
      expect(screen.getByText('Errands')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /^(Category|Tags), / })).toBeNull();
    }
  );

  it('shows the new name of a tag that another device renamed', async () => {
    const task = {
      ...toOneStepTask(milkId, 'Buy milk', 'ready'),
      tagIds: [homeId, workPlanningId],
    };
    const { server } = await openWithLabels(
      {
        labels: [toTag(homeId, 'Home'), toTag(workPlanningId, 'Planning')],
        tasks: [task],
      },
      `/tasks/${milkId}`
    );
    await screen.findByRole('button', { name: 'Tags, Home, Planning' });
    await server.labelApi.updateLabel({ id: homeId, name: 'House', changeId: workId });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await sendChanges();

    expect(screen.getByRole('button', { name: 'Tags, House, Planning' })).toBeOnTheScreen();
  });

  it('drops a tag that another device deleted', async () => {
    const labels = [toTag(homeId, 'Home'), toTag(workPlanningId, 'Planning')];
    const task = {
      ...toOneStepTask(milkId, 'Buy milk', 'ready'),
      tagIds: [homeId, workPlanningId],
    };
    const { server } = await openWithLabels({ labels, tasks: [task] }, `/tasks/${milkId}`);
    await screen.findByRole('button', { name: 'Tags, Home, Planning' });
    await server.labelApi.deleteLabel({ id: homeId, changeId: workId });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await sendChanges();

    expect(screen.getByRole('button', { name: 'Tags, Planning' })).toBeOnTheScreen();
  });
});
