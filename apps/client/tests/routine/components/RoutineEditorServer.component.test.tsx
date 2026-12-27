import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import {
  openAddPicker,
  readEntryNames,
  removeEntry,
  toRoutine,
  toSavedEntryIds,
} from '../../_fixtures/routine/routine-editor';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

const showerId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';
const vitaminsId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const morningId = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';
const cleaningId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('routine changes while the server fails', () => {
  it('sends a removal again after a failed save, and keeps the task out after opening again', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const shower = toOneStepTask(showerId, 'Shower', 'ready');
    const vitamins = toOneStepTask(vitaminsId, 'Vitamins', 'ready');
    const server = new DeviceServerFake({
      tasks: [shower, vitamins],
      routines: [toRoutine(morningId, 'Morning routine', [shower, vitamins])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    server.fail('saveRoutine');

    await removeEntry(user, 'Shower');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(readEntryNames()).toEqual(['Vitamins']);
    expect(server.routineApi.savedRequests).toEqual([]);

    server.accept('saveRoutine');
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(toSavedEntryIds(server.routineApi)).toEqual([vitaminsId]);

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    await screen.findByLabelText('Tasks and routines in this routine');
    expect(readEntryNames()).toEqual(['Vitamins']);
  });

  it('keeps an added routine on the screen, and sends the undo of it after a failed save', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const shower = toOneStepTask(showerId, 'Shower', 'ready');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [
        toRoutine(cleaningId, 'Cleaning routine', []),
        toRoutine(morningId, 'Morning routine', [shower]),
      ],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    server.fail('saveRoutine');
    await openAddPicker(user);
    await user.press(screen.getByRole('option', { name: 'Add Cleaning routine' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));
    expect(readEntryNames()).toEqual(['Shower', 'Cleaning routine']);
    server.accept('saveRoutine');
    await act(() => jest.advanceTimersByTimeAsync(20_000));
    expect(toSavedEntryIds(server.routineApi)).toEqual([showerId, cleaningId]);

    server.fail('saveRoutine');
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));
    expect(readEntryNames()).toEqual(['Shower']);
    server.accept('saveRoutine');
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(toSavedEntryIds(server.routineApi)).toEqual([showerId]);
  });

  it('archives a new task on the server once it answers after the add was undone', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      routines: [toRoutine(morningId, 'Morning routine', [])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    await user.type(await openAddPicker(user), 'Shower', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(2000));
    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['ready']);
    server.fail('saveTask');

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.getByText('No tasks or routines yet.')).toBeOnTheScreen();
    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['ready']);

    server.accept('saveTask');
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(server.taskApi.tasks.map(task => task.status)).toEqual(['archived']);
  });

  it('archives a routine while the server fails, and sends the archive once it answers', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      routines: [toRoutine(morningId, 'Morning routine', [])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    server.fail('archiveRoutine');

    await chooseInEditorMenu(user, 'Archive routine');
    await user.press(screen.getByRole('button', { name: 'Archive' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.getByRole('button', { name: 'Restore' })).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(server.routineApi.archiveRequests).toEqual([]);

    server.accept('archiveRoutine');
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(server.routineApi.savedRoutines.map(routine => routine.isArchived)).toEqual([true]);
  });

  it('dates the last run "today" once the routine starts without a connection', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const shower = toOneStepTask(showerId, 'Shower', 'ready');
    const server = new DeviceServerFake({
      tasks: [shower],
      routines: [toRoutine(morningId, 'Morning routine', [shower])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    expect(await screen.findByLabelText('Last run, Not run yet')).toBeOnTheScreen();

    await act(async () => server.connectionEvents.change(false));
    await user.press(screen.getByRole('button', { name: 'Start' }));
    await user.press(await screen.findByRole('button', { name: 'Minimize routine' }));

    expect(await screen.findByLabelText('Last run, today')).toBeOnTheScreen();
  });
});
