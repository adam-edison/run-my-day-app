import { act, screen } from '@testing-library/react-native';

import {
  homeId,
  toCategory,
  toTag,
  workId,
} from '../../../../../packages/core/tests/_fixtures/label/labels';
import { moveRow } from '../../_fixtures/form/move-row';
import {
  chooseLabelAction,
  openWithLabels,
  readLabelRows,
  sendChanges,
} from '../../_fixtures/label/label-screens';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the Categories page', () => {
  it('lists only categories, with no way to nest or collapse them', async () => {
    const labels = [toCategory(homeId, 'Home'), toTag(workId, 'Work')];

    await openWithLabels({ labels }, '/settings/categories');

    await screen.findByLabelText('Move Home');
    expect(readLabelRows('Categories')).toEqual(['Home']);
    expect(screen.queryByRole('button', { name: 'Collapse all tags' })).toBeNull();
    const actions: { name: string }[] =
      screen.getByLabelText('Move Home').props.accessibilityActions;
    expect(actions.map(({ name }) => name)).toEqual(['moveUp', 'moveDown']);
  });

  it('adds two categories in a row with Enter', async () => {
    const { user } = await openWithLabels({}, '/settings/categories');
    await user.press(await screen.findByRole('button', { name: 'Add a category' }));
    const name = screen.getByLabelText('Name');

    await user.type(name, 'Work', { submitEditing: true });
    await screen.findByText('Added "Work".');
    await user.type(name, 'Home', { submitEditing: true });

    expect(await screen.findByText('Added "Home".')).toBeOnTheScreen();
    expect(name).toHaveDisplayValue('');
    expect(readLabelRows('Categories')).toEqual(['Work', 'Home']);
  });

  it('changes the order of the categories, and sends it to the server', async () => {
    const labels = [toCategory(homeId, 'Home'), toCategory(workId, 'Work')];
    const { server } = await openWithLabels({ labels }, '/settings/categories');
    await screen.findByLabelText('Move Work');

    await moveRow('Work', 'moveUp');

    expect(readLabelRows('Categories')).toEqual(['Work', 'Home']);
    await sendChanges();
    expect(server.labelApi.labels.map(({ name }) => name)).toEqual(['Work', 'Home']);
  });

  it('keeps every change on the device while offline, and sends it once back online', async () => {
    const { user, server } = await openWithLabels({}, '/settings/categories');
    await screen.findByText('No categories yet.');
    await act(async () => server.connectionEvents.change(false));

    await user.press(screen.getByRole('button', { name: 'Add a category' }));
    await user.type(screen.getByLabelText('Name'), 'Health');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByLabelText('Move Health')).toBeOnTheScreen();
    await sendChanges();
    expect(server.labelApi.labels).toEqual([]);

    await act(async () => server.connectionEvents.change(true));
    await sendChanges();

    expect(server.labelApi.labels.map(({ name }) => name)).toEqual(['Health']);
    expect(readLabelRows('Categories')).toEqual(['Health']);
  });

  it('keeps a change that the server did not answer, and sends it again later', async () => {
    const { server } = await openWithLabels(
      { labels: [toCategory(homeId, 'Home'), toCategory(workId, 'Work')] },
      '/settings/categories'
    );
    await screen.findByLabelText('Move Work');
    server.fail('moveLabel');

    await moveRow('Work', 'moveUp');
    await sendChanges();
    expect(readLabelRows('Categories')).toEqual(['Work', 'Home']);
    expect(server.labelApi.labels.map(({ name }) => name)).toEqual(['Home', 'Work']);

    server.accept('moveLabel');
    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(server.labelApi.labels.map(({ name }) => name)).toEqual(['Work', 'Home']);
    expect(readLabelRows('Categories')).toEqual(['Work', 'Home']);
  });

  it('finds a category by a part of its name', async () => {
    const labels = [toCategory(homeId, 'Home'), toCategory(workId, 'Work')];
    const { user } = await openWithLabels({ labels }, '/settings/categories');
    await screen.findByLabelText('Move Work');

    await user.press(screen.getByRole('button', { name: 'Search categories' }));
    await user.type(screen.getByLabelText('Search categories'), 'wor');

    expect(readLabelRows('Categories')).toEqual(['Work']);
  });

  it('shows a category that another device added', async () => {
    const { server } = await openWithLabels({}, '/settings/categories');
    await screen.findByText('No categories yet.');
    await server.labelApi.createLabel({
      operationId: homeId,
      kind: 'category',
      name: 'Home',
      color: 'teal',
      parentId: null,
    });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await sendChanges();

    expect(readLabelRows('Categories')).toEqual(['Home']);
  });

  it('says that a category is gone when another device deleted it during an edit', async () => {
    const { user, server } = await openWithLabels(
      { labels: [toCategory(homeId, 'Home')] },
      '/settings/categories'
    );
    await screen.findByLabelText('Move Home');
    await chooseLabelAction(user, 'Home', 'Edit');
    await screen.findByLabelText('Name');
    await server.labelApi.deleteLabel({ id: homeId, changeId: workId });
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await sendChanges();

    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('This category was deleted on another device.')
    ).toBeOnTheScreen();
  });
});
