import { act, screen, userEvent, within } from '@testing-library/react-native';

import {
  homeId,
  toCategory,
  toTag,
  workId,
} from '../../../../../packages/core/tests/_fixtures/label/labels';
import { LabelApiFake } from '../../_fakes/label/label-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { moveRow } from '../../_fixtures/form/move-row';
import { readLabelRows } from '../../_fixtures/label/label-screens';
import { watchPageVisibility } from '../../_fixtures/page-visibility';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { closeSheet, openFilters, openViews } from '../../_fixtures/task-view/view-tools';
import { withWebDocument } from '../../_fixtures/web-platform';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('views by category and tag when something goes wrong', () => {
  it('puts a tag back in its place when its move could not be saved', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask(milkId, 'Buy milk', 'ready')]);
    const labelApi = new LabelApiFake([toTag(homeId, 'Home'), toTag(workId, 'Work')]);
    jest.spyOn(labelApi, 'moveLabel').mockRejectedValue(new Error('The disk is full'));
    await openTasks(createAppClientsFake({ taskApi, labelApi }));
    await openViews(user);
    await screen.findByLabelText('Move Work');

    await moveRow('Work', 'moveUp');

    expect(await screen.findByText('This change was not saved. Try again.')).toBeOnTheScreen();
    expect(readLabelRows('Tags')).toEqual(['Home', 'Work']);
  });

  it('says that a category is gone when it was deleted on another device before its move', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask(milkId, 'Buy milk', 'ready')]);
    const labels = [toCategory(homeId, 'Home'), toCategory(workId, 'Work')];
    const labelApi = new LabelApiFake(labels);
    await openTasks(createAppClientsFake({ taskApi, labelApi }));
    await openViews(user);
    await screen.findByLabelText('Move Work');
    await labelApi.deleteLabel({ id: workId });

    await moveRow('Work', 'moveUp');

    expect(
      await screen.findByText('This category was deleted on another device.')
    ).toBeOnTheScreen();
    expect(readLabelRows('Categories')).toEqual(['Home']);
  });

  it('keeps the view of a tag with its changed filter through a page reload, also when the tags load late', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = { ...toOneStepTask(milkId, 'Buy milk', 'ready'), tagIds: [homeId] };
    const taskApi = new TaskApiFake([task]);
    const labels = [toTag(homeId, 'Home')];
    const clients = createAppClientsFake({ taskApi, labelApi: new LabelApiFake(labels) });

    await withWebDocument(async () => {
      const hidePage = watchPageVisibility();
      await openTasks(clients);
      await openViews(user);
      await user.press(await screen.findByRole('button', { name: 'Home' }));
      const filters = within(await openFilters(user));
      await user.press(filters.getByRole('button', { name: 'Add filter' }));
      await closeSheet(user);
      await hidePage();
      await screen.unmount();

      const lateLabelApi = new LabelApiFake(labels);
      jest.spyOn(lateLabelApi, 'listLabels').mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 500));
        return labels;
      });
      const nextClients = createAppClientsFake({ taskApi, labelApi: lateLabelApi });
      await openTasks({ ...nextClients, keptInput: clients.keptInput });
      await act(() => jest.advanceTimersByTimeAsync(1000));

      expect(screen.getByRole('button', { name: /^View, Home/ })).toBeOnTheScreen();
    });
  });
});
