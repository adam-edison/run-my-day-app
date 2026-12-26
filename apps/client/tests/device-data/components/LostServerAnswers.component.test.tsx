import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { checkOffStep, completeOpenTask } from '../../_fixtures/task/step-done';
import { addToSteps } from '../../_fixtures/task/step-list';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('changes whose server answer is lost or late', () => {
  it('sends a new task again and keeps one copy of it, and adds a second task with the same title', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake();
    const createTask = jest.spyOn(server.taskApi, 'createTask');
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByText('No tasks yet.');

    server.loseNextAnswer('createTask');
    await user.type(await openAddWindow(user), 'Pay rent', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(createTask).toHaveBeenCalledTimes(2);
    expect(screen.getAllByRole('link', { name: 'Pay rent' })).toHaveLength(1);
    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Pay rent']);

    await user.type(await openAddWindow(user), 'Pay rent', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Pay rent', 'Pay rent']);
  });

  it('keeps one added step when the answer to its save is lost and the save is sent again', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [toOneStepTask(id, 'Clean kitchen', 'ready')] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);
    await screen.findByLabelText('Step 1');

    server.loseNextAnswer('saveTask');
    await addToSteps(user, 'Step', 'Counters');
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    expect(server.taskApi.savedRequests).toHaveLength(2);
    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(server.taskApi.tasks[0]?.steps.map(step => step.title)).toEqual([
      'Clean kitchen',
      'Counters',
    ]);

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);

    expect(await screen.findByLabelText('Step 2')).toHaveTextContent('Counters');
    expect(screen.queryByLabelText('Step 3')).toBeNull();
  });

  it('sends a completion again with the same change ID when its answer is lost', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [toOneStepTask(id, 'Vitamins', 'ready')] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);

    server.loseNextAnswer('completeTask');
    await completeOpenTask(user);
    await act(() => jest.advanceTimersByTimeAsync(20_000));

    const [first, second, ...others] = server.taskApi.completedTasks;
    expect(first).toEqual({ id, changeId: expect.any(String) });
    expect(second).toEqual(first);
    expect(others).toEqual([]);
    expect(screen.getByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
  });

  it('keeps the first time of a step that was already done elsewhere, with no message', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({ tasks: [toOneStepTask(id, 'Clean kitchen', 'ready')] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);
    await screen.findByLabelText('Step 1');
    await server.taskApi.markStepDone({ id, stepId: id, timeSpentSeconds: 1200 });

    await checkOffStep(user, 'Clean kitchen', '500');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('checkbox', { name: 'Clean kitchen done' })).toBeChecked();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(server.taskApi.tasks[0]?.steps[0]).toMatchObject({
      status: 'done',
      timeSpentSeconds: 1200,
    });

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${id}`);

    expect(await screen.findByRole('checkbox', { name: 'Clean kitchen done' })).toBeChecked();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
