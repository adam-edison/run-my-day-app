import { act, screen, userEvent, within } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { openAddPicker, readEntryNames, toRoutine } from '../../_fixtures/routine/routine-editor';

const routineId = '3c9b8d4f-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('sending the tasks that are added in the routine editor', () => {
  it('adds a task once when the answer of the server is lost after the save', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      routines: [toRoutine(routineId, 'Morning routine', [])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${routineId}`);
    const createTask = jest.spyOn(server.taskApi, 'createTask');
    server.loseNextAnswer('createTask');

    await user.type(await openAddPicker(user), 'Pack gym bag', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(5000));

    expect(createTask).toHaveBeenCalledTimes(2);
    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Pack gym bag']);
    expect(readEntryNames()).toEqual(['Pack gym bag']);

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${routineId}`);
    await screen.findByLabelText('Tasks and routines in this routine');

    expect(readEntryNames()).toEqual(['Pack gym bag']);

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    const list = within(await screen.findByLabelText('Tasks'));

    expect(list.getAllByRole('link', { name: /^Pack gym bag/ })).toHaveLength(1);
  });

  it('adds a second task with the same title after the first was sent', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      routines: [toRoutine(routineId, 'Morning routine', [])],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/routines/${routineId}`);

    await user.type(await openAddPicker(user), 'Pack gym bag', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Pack gym bag']);

    await user.type(await openAddPicker(user), 'Pack gym bag', { submitEditing: true });
    await user.press(screen.getByRole('option', { name: 'Create task “Pack gym bag”' }));
    await act(() => jest.advanceTimersByTimeAsync(2000));

    expect(readEntryNames()).toEqual(['Pack gym bag', 'Pack gym bag']);
    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Pack gym bag', 'Pack gym bag']);
    expect(new Set(server.taskApi.tasks.map(task => task.id)).size).toBe(2);
  });
});
