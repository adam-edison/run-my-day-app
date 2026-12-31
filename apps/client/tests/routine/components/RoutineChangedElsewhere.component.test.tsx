import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { openAddPicker, readEntryNames, toRoutine } from '../../_fixtures/routine/routine-editor';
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

describe('an open routine while another device makes changes', () => {
  it('shows the new title of one task and the Archived status of another, and still saves a new name', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const shower = toOneStepTask(showerId, 'Shower', 'ready');
    const vitamins = toOneStepTask(vitaminsId, 'Vitamins', 'ready');
    const server = new DeviceServerFake({
      tasks: [shower, vitamins],
      routines: [toRoutine(morningId, 'Morning routine', [shower, vitamins])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    const name = await screen.findByLabelText('Name');
    await server.taskApi.saveTask({ id: showerId, title: 'Cold shower', editEventId: null });
    await server.taskApi.saveTask({ id: vitaminsId, status: 'archived', editEventId: null });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readEntryNames()).toEqual(['Cold shower', 'Vitamins']);
    expect(screen.getByRole('link', { name: /^Vitamins, Archived, / })).toBeOnTheScreen();

    await user.type(name, ' early');
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(server.routineApi.savedRoutines).toMatchObject([
      {
        name: 'Morning routine early',
        entries: [{ task: { id: showerId } }, { task: { id: vitaminsId } }],
      },
    ]);
  });

  it('shows the new length of an included routine, and keeps it in the routine when it is archived', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const wipe = toOneStepTask(showerId, 'Wipe counter', 'ready');
    const mop = toOneStepTask(vitaminsId, 'Mop floor', 'ready');
    const cleaning = toRoutine(cleaningId, 'Cleaning routine', [wipe]);
    const server = new DeviceServerFake({
      tasks: [wipe, mop],
      routines: [cleaning, toRoutine(morningId, 'Morning routine', [cleaning])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    expect(
      await screen.findByRole('link', { name: 'Cleaning routine, Included routine, 5 min' })
    ).toBeOnTheScreen();
    const request = {
      id: cleaningId,
      name: 'Cleaning routine',
      entries: [{ taskId: showerId }, { taskId: vitaminsId }],
      editEventId: null,
    };
    await server.routineApi.saveRoutine(request, new AbortController().signal);
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(
      screen.getByRole('link', { name: 'Cleaning routine, Included routine, 10 min' })
    ).toBeOnTheScreen();

    await server.routineApi.archiveRoutine({ id: cleaningId });
    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));
    await user.type(screen.getByLabelText('Name'), ' early');
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(
      screen.getByRole('link', { name: 'Cleaning routine, Included routine, Archived, 10 min' })
    ).toBeOnTheScreen();
    expect(server.routineApi.savedRoutines.at(-1)).toMatchObject({
      name: 'Morning routine early',
      entries: [{ routine: { id: cleaningId } }],
    });
  });

  it('shows Restore without a message when the routine was already archived elsewhere', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      routines: [toRoutine(morningId, 'Morning routine', [])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    await screen.findByLabelText('Name');
    await server.routineApi.archiveRoutine({ id: morningId });

    await chooseInEditorMenu(user, 'Archive routine');
    await user.press(screen.getByRole('button', { name: 'Archive' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('button', { name: 'Restore' })).toBeOnTheScreen();
    expect(screen.queryByText('Archive this routine?')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('closes the picker when another device archives the routine', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      routines: [toRoutine(morningId, 'Morning routine', [])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    await user.type(await openAddPicker(user), 'Stre');
    await server.routineApi.archiveRoutine({ id: morningId });

    await act(async () => server.changeStream.sendSignal({ type: 'changed', area: 'copy' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.queryByLabelText('Task, routine, or view')).toBeNull();
    expect(screen.getByRole('button', { name: 'Restore' })).toBeOnTheScreen();
  });

  it('says that a new name is not saved when the routine was archived elsewhere', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      routines: [toRoutine(morningId, 'Morning routine', [])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${morningId}`);
    const name = await screen.findByLabelText('Name');
    server.refuse('saveRoutine', 'routineLocked');

    await user.type(name, ' early');
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'This routine was archived elsewhere, so it cannot be edited. Your changes are not saved.'
    );
    expect(server.routineApi.savedRoutines.map(routine => routine.name)).toEqual([
      'Morning routine',
    ]);
  });
});
