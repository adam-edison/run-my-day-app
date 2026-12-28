import { screen } from '@testing-library/react-native';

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
  readLabelRows,
  sendChanges,
} from '../../_fixtures/label/label-screens';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const bankId = '7f0e8d2a-0f5c-4c65-8f4a-2c3b6b9c1e33';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('deleting categories and tags', () => {
  it('asks with the number of tasks, changes nothing after Cancel, and then moves nested tags up one level', async () => {
    const labels = [toTag(homeId, 'Home'), toTag(gardenId, 'Garden', { parentId: homeId })];
    const tasks = [
      { ...toOneStepTask(milkId, 'Buy milk', 'ready'), tagIds: [homeId] },
      { ...toOneStepTask(bankId, 'Call bank', 'ready'), tagIds: [homeId, gardenId] },
    ];
    const { user, server } = await openWithLabels({ labels, tasks }, '/settings/tags');
    await screen.findByLabelText('Move Home');

    await chooseLabelAction(user, 'Home', 'Delete');
    expect(await screen.findByText('"Home" will be removed from 2 tasks.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(readLabelRows('Tags')).toEqual(['Home', '> Garden']);

    await chooseLabelAction(user, 'Home', 'Delete');
    await user.press(await screen.findByRole('button', { name: 'Delete' }));

    await screen.findByLabelText('Move Garden');
    await sendChanges();
    expect(readLabelRows('Tags')).toEqual(['Garden']);
    expect(server.labelApi.labels).toMatchObject([{ id: gardenId, parentId: null }]);
  });

  it('deletes a category that is on no tasks', async () => {
    const labels = [toCategory(homeId, 'Home'), toCategory(workId, 'Work')];
    const { user, server } = await openWithLabels({ labels }, '/settings/categories');
    await screen.findByLabelText('Move Home');

    await chooseLabelAction(user, 'Home', 'Delete');
    expect(await screen.findByText('"Home" is on no tasks.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    await sendChanges();
    expect(readLabelRows('Categories')).toEqual(['Work']);
    expect(server.labelApi.labels.map(({ name }) => name)).toEqual(['Work']);
  });
});
