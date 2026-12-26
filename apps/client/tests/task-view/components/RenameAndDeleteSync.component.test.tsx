import { act, screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import {
  chooseView,
  closeSheet,
  openFilters,
  openViews,
} from '../../_fixtures/task-view/view-tools';

const milkId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const rentId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';
const errandsId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const readingId = '1c7b6d2f-3e4a-4f6b-9c8d-0e1f2a3b4c5d';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('sending the rename and the deletion of a task view', () => {
  it('sends a rename and a deletion once the server answers again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')],
      taskViews: [toTaskView(errandsId, 'Errands'), toTaskView(readingId, 'Reading')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');

    server.fail('renameTaskView');
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'More for Reading' }));
    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    const name = await screen.findByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Books');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    await act(() => jest.advanceTimersByTimeAsync(500));

    const renamedViews = await openViews(user);
    expect(within(renamedViews).getByRole('button', { name: 'Books' })).toBeOnTheScreen();
    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['Errands', 'Reading']);

    server.accept('renameTaskView');
    await act(() => jest.advanceTimersByTimeAsync(4000));

    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['Errands', 'Books']);

    server.fail('deleteTaskView');
    await user.press(screen.getByRole('button', { name: 'More for Books' }));
    await user.press(screen.getByRole('menuitem', { name: 'Delete' }));
    const dialog = await screen.findByLabelText('Delete this view?');
    await user.press(within(dialog).getByRole('button', { name: 'Delete' }));
    await act(() => jest.advanceTimersByTimeAsync(500));

    const keptViews = await openViews(user);
    expect(within(keptViews).getByRole('button', { name: 'Errands' })).toBeOnTheScreen();
    expect(within(keptViews).queryByRole('button', { name: 'Books' })).toBeNull();
    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['Errands', 'Books']);

    server.accept('deleteTaskView');
    await act(() => jest.advanceTimersByTimeAsync(4000));

    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['Errands']);
  });

  it('sends a rename made after the session expired, once the user signs in again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')],
      taskViews: [toTaskView(errandsId, 'Errands')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'More for Errands' }));
    await user.press(screen.getByRole('menuitem', { name: 'Rename' }));
    const name = await screen.findByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Shopping');

    server.expireSession();
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeOnTheScreen();
    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['Errands']);

    await act(async () => server.signIn());
    await act(() => jest.advanceTimersByTimeAsync(1000));

    const renamedViews = await openViews(user);
    expect(within(renamedViews).getByRole('button', { name: 'Shopping' })).toBeOnTheScreen();
    expect(server.taskViewApi.taskViews.map(view => view.name)).toEqual(['Shopping']);
  });
});

describe('task views that another device changes', () => {
  it('follows a rename and a deletion from another device, and keeps the open view', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const changeAppState = watchAppState();
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(milkId, 'Buy milk', 'ready')],
      taskViews: [toTaskView(errandsId, 'Errands'), toTaskView(readingId, 'Reading')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'Errands');

    await server.taskViewApi.renameTaskView({ id: readingId, name: 'Books' });
    await changeAppState('active');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'View, Errands, 1 task' })).toBeOnTheScreen();
    const renamedViews = await openViews(user);
    expect(within(renamedViews).getByRole('button', { name: 'Books' })).toBeOnTheScreen();
    expect(within(renamedViews).queryByRole('button', { name: 'Reading' })).toBeNull();

    await server.taskViewApi.deleteTaskView({ id: readingId });
    await changeAppState('active');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'View, Errands, 1 task' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Books' })).toBeNull();
  });

  it('keeps an unsaved filter of the open view that another device deleted, and saves it as a new view', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [
        toOneStepTask(milkId, 'Buy milk', 'ready'),
        toOneStepTask(rentId, 'Pay rent', 'ready'),
      ],
      taskViews: [toTaskView(errandsId, 'Errands')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'Errands');
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));

    await server.taskViewApi.deleteTaskView({ id: errandsId });
    await user.type(within(filters).getByLabelText('Value'), 'milk');
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeOnTheScreen();
    expect(within(filters).getByLabelText('Value')).toHaveDisplayValue('milk');

    await closeSheet(user);

    expect(screen.getByText('This view was deleted on another device.')).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Buy milk']);

    await user.press(screen.getByRole('button', { name: 'Save view' }));
    await user.type(await screen.findByLabelText('Name'), 'Milk run');
    await user.press(screen.getByRole('button', { name: 'Save' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'View, Milk run, 1 task' })).toBeOnTheScreen();
    expect(screen.queryByText('This view was deleted on another device.')).toBeNull();

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await chooseView(user, 'Milk run');

    expect(readTaskTitles()).toEqual(['Buy milk']);
  });
});
