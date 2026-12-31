import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { HistoryApiFake } from '../../_fakes/history/history-api.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toSaveEntry } from '../../_fixtures/device-data/device-entries';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';
import { readEntryNames, toRoutine } from '../../_fixtures/routine/routine-editor';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';

const rentId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';
const routineId = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('open screens while another device makes changes', () => {
  it('shows the new title of a task on the open Tasks screen within 2 seconds', async () => {
    const server = new DeviceServerFake({ tasks: [toOneStepTask(rentId, 'Pay rent', 'ready')] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByRole('link', { name: 'Pay rent' });
    const request = { id: rentId, title: 'Pay March rent', editEventId: null };
    await server.taskApi.saveTask(request);

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readTaskTitles()).toEqual(['Pay March rent']);
  });

  it('shows the new date of a task, and drops a task that another device archived', async () => {
    const booksId = '1b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
    const books = toOneStepTask(booksId, 'Return library books', 'ready');
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(rentId, 'Pay rent', 'ready'), books],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByRole('link', { name: 'Return library books' });
    const due = { date: '2099-12-18', time: null, isOptional: false };
    await server.taskApi.saveTask({ id: rentId, due, editEventId: null });
    await server.taskApi.saveTask({ id: booksId, status: 'archived', editEventId: null });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readTaskTitles()).toEqual(['Pay rent']);
    expect(screen.getByRole('link', { name: 'Pay rent, Dec 18 2099' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'View, All tasks, 1 task' })).toBeOnTheScreen();
  });

  it('reads again for a change that arrives while the first read runs and a refused save is sent', async () => {
    const milkId = '7f0e8d2a-0f5c-4c65-8f40-2c3b6b9c1e33';
    const rent = toOneStepTask(rentId, 'Pay rent', 'ready');
    const milk = toOneStepTask(milkId, 'Buy milk', 'ready');
    const server = new DeviceServerFake({ tasks: [rent, milk] });
    const database = await openDeviceDatabase();
    const { store } = await createOpenDeviceData(database).whenOpen();
    const noLists = {
      routines: [],
      taskViews: [],
      playlists: [],
      playedTracks: [],
      blocks: [],
      labels: [],
      history: [],
    };
    const loadedAt = '2026-12-17T08:00:00.000Z';
    store.replaceWithServerCopy({ ...noLists, tasks: [rent, milk], loadedAt });
    const entry = toSaveEntry('a1b2c3d4-0000-4000-8000-000000000001', milkId, 'Buy oat milk');
    store.saveTask({ ...milk, title: 'Buy oat milk' }, { entry, itemId: milkId });
    server.refuse('saveTask', 'routineTooLong');
    const readCopy = jest.spyOn(server.apis.deviceCopyApi, 'readCopy');
    readCopy.mockReturnValueOnce(new Promise(() => undefined));
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByRole('link', { name: 'Pay rent' });
    expect(readCopy).toHaveBeenCalledTimes(1);
    const request = { id: rentId, title: 'Pay March rent', editEventId: null };
    await server.taskApi.saveTask(request);

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readCopy).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('link', { name: 'Pay March rent' })).toBeOnTheScreen();
  });

  it('connects to the changes again when the app is at the front again', async () => {
    const changeAppState = watchAppState();
    const server = new DeviceServerFake();
    const watch = jest.spyOn(server.changeStream, 'watch');
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByText('No tasks yet.');
    expect(watch).toHaveBeenCalledTimes(1);

    await changeAppState('active');

    expect(watch).toHaveBeenCalledTimes(2);
  });

  it('shows the new priority in the open task, and keeps the title being typed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [toOneStepTask(rentId, 'Pay rent', 'ready')] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${rentId}`);
    const title = await screen.findByLabelText('Title');
    await user.type(title, ' today', { skipBlur: true });
    const change = { title: 'Pay March rent', priority: 'high' as const };
    await server.taskApi.saveTask({ id: rentId, ...change, editEventId: null });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(title).toHaveDisplayValue('Pay rent today');
    expect(screen.getByRole('button', { name: 'Priority, P2 - High' })).toBeOnTheScreen();
    expect(server.taskApi.tasks).toMatchObject([{ title: 'Pay rent today', priority: 'high' }]);
  });

  it('stops the edits of the open task when another device makes it Done', async () => {
    const server = new DeviceServerFake({ tasks: [toOneStepTask(rentId, 'Pay rent', 'ready')] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${rentId}`);
    await screen.findByRole('button', { name: 'Priority, No priority' });
    await server.taskApi.completeTask({ id: rentId });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Priority, No priority' })).toBeNull();
  });

  it('shows a routine with its new name on the open Routines screen', async () => {
    const server = new DeviceServerFake({
      routines: [toRoutine(routineId, 'Morning routine', [])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/routines');
    await screen.findByRole('link', { name: /^Morning routine/ });
    const request = { id: routineId, name: 'Weekday routine', editEventId: null };
    await server.routineApi.saveRoutine(request, new AbortController().signal);

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('link', { name: /^Weekday routine/ })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Morning routine/ })).toBeNull();
  });

  it('shows the new name and a removed entry in the open routine', async () => {
    const rent = toOneStepTask(rentId, 'Pay rent', 'ready');
    const server = new DeviceServerFake({
      tasks: [rent],
      routines: [toRoutine(routineId, 'Morning routine', [rent])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${routineId}`);
    const name = await screen.findByLabelText('Name');
    const namesBefore = readEntryNames();
    const request = { id: routineId, name: 'Weekday routine', entries: [], editEventId: null };
    await server.routineApi.saveRoutine(request, new AbortController().signal);

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(namesBefore).toEqual(['Pay rent']);
    expect(name).toHaveDisplayValue('Weekday routine');
    expect(screen.queryByText('Pay rent')).toBeNull();
  });

  it.each([
    { name: 'a task', area: 'copy' as const },
    { name: 'a comment', area: 'comments' as const },
  ])('reads the open History again when another device changes $name', async ({ area }) => {
    const historyApi = new HistoryApiFake([]);
    const server = new DeviceServerFake({ tasks: [toOneStepTask(rentId, 'Pay rent', 'ready')] });
    const database = await openDeviceDatabase();
    const clients = { ...createDeviceAppClients(database, server), historyApi };
    await openSignedInScreens(clients, '/history');
    await act(() => jest.advanceTimersByTimeAsync(2000));
    jest.spyOn(historyApi, 'listActivityLog').mockResolvedValue([
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-18T05:00:00.000Z',
        itemType: 'task',
        itemId: rentId,
        eventType: 'edited',
        changes: { title: { old: 'Pay rent', new: 'Pay March rent' } },
      },
    ]);

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('button', { name: /Pay March rent, Edited, Task$/ })).toBeOnTheScreen();
  });

  it('shows a comment from another device on the open Notes page, and keeps the comment being typed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [toOneStepTask(rentId, 'Pay rent', 'ready')] });
    const taskCommentApi = new TaskCommentApiFake();
    const database = await openDeviceDatabase();
    const clients = { ...createDeviceAppClients(database, server), taskCommentApi };
    await openSignedInScreens(clients, `/tasks/${rentId}/notes`);
    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), 'Ask Sam', { skipBlur: true });
    await taskCommentApi.addComment({
      taskId: rentId,
      text: 'The bank is closed today',
      operationId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      editEventId: null,
    });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'comments' }));

    expect(screen.getByText('The bank is closed today')).toBeOnTheScreen();
    expect(screen.getByLabelText('New comment')).toHaveDisplayValue('Ask Sam');
  });
});
