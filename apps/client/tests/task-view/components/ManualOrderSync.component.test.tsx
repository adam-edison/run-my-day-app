import { act, screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { moveRow } from '../../_fixtures/form/move-row';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toManualTaskView } from '../../_fixtures/task-view/task-view';
import { chooseView } from '../../_fixtures/task-view/view-tools';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const rentId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';
const viewId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a manual order that the server also changes', () => {
  it('keeps an order from another device when a task is added offline here', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask(milkId, 'Buy milk', 'ready'),
        toOneStepTask(rentId, 'Pay rent', 'ready'),
      ],
      taskViews: [toManualTaskView(viewId, 'My order', [milkId, rentId])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'My order');

    await act(async () => server.connectionEvents.change(false));
    await user.type(await openAddWindow(user), 'Fix sink', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readTaskTitles()).toEqual(['Buy milk', 'Pay rent', 'Fix sink']);

    await server.taskViewApi.saveManualOrder({ id: viewId, taskIds: [rentId, milkId] });
    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk', 'Fix sink']);

    await screen.unmount();
    const otherDatabase = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(otherDatabase, server), '/tasks');
    await chooseView(user, 'My order');

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk', 'Fix sink']);
  });

  it('sends an order again after a server error, and keeps a refused order on the device', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask(milkId, 'Buy milk', 'ready'),
        toOneStepTask(rentId, 'Pay rent', 'ready'),
      ],
      taskViews: [toManualTaskView(viewId, 'My order', [milkId, rentId])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'My order');

    server.fail('saveManualOrder');
    await moveRow('Pay rent', 'moveUp');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk']);
    expect(server.taskViewApi.taskViews).toMatchObject([{ manualOrder: [milkId, rentId] }]);

    server.accept('saveManualOrder');
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(server.taskViewApi.taskViews).toMatchObject([{ manualOrder: [rentId, milkId] }]);

    server.refuse('saveManualOrder', 'invalid');
    await moveRow('Buy milk', 'moveUp');

    expect(await screen.findByText('Not saved. The server refused this change.')).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Buy milk', 'Pay rent']);

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'My order');

    expect(readTaskTitles()).toEqual(['Buy milk', 'Pay rent']);
    expect(server.taskViewApi.taskViews).toMatchObject([{ manualOrder: [rentId, milkId] }]);
  });

  it('keeps the order without handles when another device deletes the view, and saves it as a new view', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const changeAppState = watchAppState();
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask(milkId, 'Buy milk', 'ready'),
        toOneStepTask(rentId, 'Pay rent', 'ready'),
      ],
      taskViews: [toManualTaskView(viewId, 'My order', [rentId, milkId])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'My order');

    expect(screen.getAllByLabelText(/^Move /)).toHaveLength(2);

    await server.taskViewApi.deleteTaskView({ id: viewId });
    await changeAppState('active');
    await act(() => jest.advanceTimersByTimeAsync(500));

    expect(screen.getByText('This view was deleted on another device.')).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk']);
    expect(screen.queryAllByLabelText(/^Move /)).toHaveLength(0);

    await user.press(screen.getByRole('button', { name: 'Save view' }));
    const dialog = await screen.findByLabelText('Save view');
    await user.type(within(dialog).getByLabelText('Name'), 'New order');
    await user.press(within(dialog).getByRole('button', { name: 'Save' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getAllByLabelText(/^Move /)).toHaveLength(2);
    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk']);
    expect(server.taskViewApi.taskViews).toMatchObject([
      { name: 'New order', manualOrder: [rentId, milkId] },
    ]);
  });

  it('sends an order that was changed after the session expired, once the user signs in again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask(milkId, 'Buy milk', 'ready'),
        toOneStepTask(rentId, 'Pay rent', 'ready'),
      ],
      taskViews: [toManualTaskView(viewId, 'My order', [milkId, rentId])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'My order');

    server.expireSession();
    await moveRow('Pay rent', 'moveUp');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(server.taskViewApi.taskViews).toMatchObject([{ manualOrder: [milkId, rentId] }]);

    await act(async () => server.signIn());
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(server.taskViewApi.taskViews).toMatchObject([{ manualOrder: [rentId, milkId] }]);
  });
});
