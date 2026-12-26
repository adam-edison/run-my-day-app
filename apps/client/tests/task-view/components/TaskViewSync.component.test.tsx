import { act, screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { chooseView, closeSheet, openSorts } from '../../_fixtures/task-view/view-tools';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('sending the sort of a saved task view', () => {
  it('keeps a sort made just before the app goes to the background, also after the app opens again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const changeAppState = watchAppState();
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Reply to boss', 'ready'),
        toOneStepTask('6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22', 'Reply to Ann', 'ready'),
      ],
      taskViews: [toTaskView('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Replies')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'Replies');
    await user.press(within(await openSorts(user)).getByRole('button', { name: 'Add sort' }));

    await changeAppState('background');
    await act(() => jest.advanceTimersByTimeAsync(500));

    expect(server.taskViewApi.taskViews).toMatchObject([
      { name: 'Replies', sorts: [{ property: 'title', direction: 'ascending' }] },
    ]);

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'Replies');

    expect(readTaskTitles()).toEqual(['Reply to Ann', 'Reply to boss']);
  });

  it('sends a sort again after a server error, and shows a refusal', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Reply to boss', 'ready'),
        toOneStepTask('6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22', 'Reply to Ann', 'ready'),
      ],
      taskViews: [toTaskView('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Replies')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'Replies');

    server.fail('updateTaskView');
    const sorts = await openSorts(user);
    await user.press(within(sorts).getByRole('button', { name: 'Add sort' }));
    await closeSheet(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Reply to Ann', 'Reply to boss']);
    expect(server.taskViewApi.taskViews).toMatchObject([{ name: 'Replies', sorts: [] }]);

    server.accept('updateTaskView');
    await act(() => jest.advanceTimersByTimeAsync(4000));

    expect(server.taskViewApi.taskViews).toMatchObject([
      { name: 'Replies', sorts: [{ property: 'title', direction: 'ascending' }] },
    ]);

    server.refuse('updateTaskView', 'invalid');
    await user.press(screen.getByRole('button', { name: '1 sort' }));
    await user.press(screen.getByRole('button', { name: 'Remove sort Title' }));
    await closeSheet(user);
    await act(() => jest.advanceTimersByTimeAsync(500));

    expect(await screen.findByText('Not saved. The server refused this change.')).toBeOnTheScreen();
  });

  it('keeps a sort made when the session expired, and saves it after signing in again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Reply to boss', 'ready'),
        toOneStepTask('6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22', 'Reply to Ann', 'ready'),
      ],
      taskViews: [toTaskView('0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c', 'Replies')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'Replies');

    server.expireSession();
    await user.press(within(await openSorts(user)).getByRole('button', { name: 'Add sort' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(server.taskViewApi.taskViews).toMatchObject([{ name: 'Replies', sorts: [] }]);

    await act(async () => server.signIn());
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await chooseView(user, 'Replies');

    expect(readTaskTitles()).toEqual(['Reply to Ann', 'Reply to boss']);
    expect(server.taskViewApi.taskViews).toMatchObject([
      { name: 'Replies', sorts: [{ property: 'title', direction: 'ascending' }] },
    ]);
  });
});
