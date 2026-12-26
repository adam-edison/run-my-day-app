import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const message = 'This task changed elsewhere after you checked it off, so it cannot be undone.';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('an Undo that the server can never accept', () => {
  it('shows the step as done and says that it cannot be undone, when another device checked it off first', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = toOneStepTask(taskId, 'Dishes', 'ready');
    const stepId = task.steps[0]!.id;
    const server = new DeviceServerFake({ tasks: [task] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${taskId}`);
    await screen.findByLabelText('Title');

    await act(async () => server.connectionEvents.change(false));
    await user.press(screen.getByRole('checkbox', { name: 'Mark Dishes done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('checkbox', { name: 'Mark Dishes done' })).toBeOnTheScreen();
    await server.taskApi.markStepDone({ id: taskId, stepId, timeSpentSeconds: 60 });
    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.getByRole('checkbox', { name: 'Dishes done' })).toBeChecked();
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(screen.queryByText('Not saved.')).toBeNull();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('says it once when the task was closed, and then shows later changes from other devices', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = toOneStepTask(taskId, 'Dishes', 'ready');
    const [dishes] = task.steps;
    const floor = { ...dishes!, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02', title: 'Floor' };
    const server = new DeviceServerFake({ tasks: [{ ...task, steps: [dishes!, floor] }] });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await user.press(await screen.findByRole('link', { name: 'Dishes' }));

    await act(async () => server.connectionEvents.change(false));
    await user.press(await screen.findByRole('checkbox', { name: 'Mark Dishes done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    const stepDone = { id: taskId, stepId: dishes!.id, timeSpentSeconds: 60 };
    await server.taskApi.markStepDone(stepDone);
    await server.taskApi.saveTask({ id: taskId, title: 'Wash the dishes', editEventId: null });
    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    await user.press(await screen.findByRole('link', { name: 'Wash the dishes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await user.press(await screen.findByRole('link', { name: 'Wash the dishes' }));
    await screen.findByLabelText('Title');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByRole('alert')).toBeNull();
  });
});
