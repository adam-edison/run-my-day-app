import { act, screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { moveRow } from '../../_fixtures/form/move-row';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toManualTaskView, toTaskView } from '../../_fixtures/task-view/task-view';
import {
  chooseView,
  closeSheet,
  openFilters,
  openViews,
} from '../../_fixtures/task-view/view-tools';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const bankId = '7f0e8d2a-0f5c-4c65-8f4a-2c3b6b9c1e33';
const rentId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';
const orderId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const oldListId = '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('task views without the server', () => {
  it('orders, filters, renames, and deletes views offline, and sends every change once back online', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask(milkId, 'Buy milk', 'ready'),
        toOneStepTask(bankId, 'Call bank', 'ready'),
        toOneStepTask(rentId, 'Pay rent', 'ready'),
      ],
      taskViews: [
        toManualTaskView(orderId, 'My order', [milkId, bankId, rentId]),
        toTaskView(oldListId, 'Old list'),
      ],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'My order');
    await act(async () => server.connectionEvents.change(false));

    await moveRow('Pay rent', 'moveUp');
    await moveRow('Pay rent', 'moveUp');

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk', 'Call bank']);
    expect(await screen.findByText('Saved on this device.')).toBeOnTheScreen();

    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.type(within(filters).getByLabelText('Value'), 'b');
    await closeSheet(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(readTaskTitles()).toEqual(['Buy milk', 'Call bank']);
    expect(screen.getByText('Saved on this device.')).toBeOnTheScreen();

    await user.press(
      within(await openViews(user)).getByRole('button', { name: 'More for My order' })
    );
    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    const name = await screen.findByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Errands');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    await user.press(
      within(await openViews(user)).getByRole('button', { name: 'More for Old list' })
    );
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = await screen.findByLabelText('Delete this view?');
    await user.press(within(dialog).getByRole('button', { name: 'Delete' }));
    await screen.unmount();

    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'Errands');

    expect(readTaskTitles()).toEqual(['Buy milk', 'Call bank']);
    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['My order', 'Old list']);
    const views = await openViews(user);
    expect(within(views).queryByRole('button', { name: 'Old list' })).toBeNull();

    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(server.taskViewApi.taskViews).toMatchObject([
      {
        name: 'Errands',
        manualOrder: [rentId, milkId, bankId],
        filter: { conditions: [{ property: 'title', operator: 'contains', value: 'b' }] },
      },
    ]);
  });

  it('opens the views of the device offline, and sends a view added offline once back online', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask(milkId, 'Buy milk', 'ready'),
        toOneStepTask(rentId, 'Pay rent', 'ready'),
      ],
      taskViews: [toManualTaskView(orderId, 'My order', [rentId, milkId])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByRole('link', { name: 'Buy milk' });
    await screen.unmount();
    server.connectionEvents.change(false);
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'My order');

    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk']);

    await chooseView(user, 'All tasks');
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.type(within(filters).getByLabelText('Value'), 'rent');
    await closeSheet(user);
    await user.press(screen.getByRole('button', { name: 'Save view' }));
    await user.type(await screen.findByLabelText('Name'), 'Bills');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'View, Bills, 1 task' })).toBeOnTheScreen();
    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['My order']);

    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['My order', 'Bills']);
    await screen.unmount();
    const otherDatabase = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(otherDatabase, server), '/tasks');
    await chooseView(user, 'Bills');

    expect(readTaskTitles()).toEqual(['Pay rent']);
  });

  it('shows the views of the device when the server cannot list them, and sends a new view once the server answers again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')],
      taskViews: [toTaskView(oldListId, 'Bills')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByRole('link', { name: 'Buy milk' });
    await screen.unmount();
    server.fail('listTaskViews');
    server.fail('createTaskView');
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');

    const views = await openViews(user);
    expect(await within(views).findByRole('button', { name: 'Bills' })).toBeOnTheScreen();

    await user.press(within(views).getByRole('button', { name: 'All tasks' }));
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.type(within(filters).getByLabelText('Value'), 'milk');
    await closeSheet(user);
    await user.press(screen.getByRole('button', { name: 'Save view' }));
    await user.type(await screen.findByLabelText('Name'), 'Dairy');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'View, Dairy, 1 task' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Save view')).toBeNull();
    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['Bills']);

    server.accept('listTaskViews');
    server.accept('createTaskView');
    await act(() => jest.advanceTimersByTimeAsync(10_000));

    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['Bills', 'Dairy']);
  });
});
