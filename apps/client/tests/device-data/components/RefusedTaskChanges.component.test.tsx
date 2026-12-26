import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('task changes that the server refuses', () => {
  it('keeps an offline edit of a task locked elsewhere on the device, and shows the refusal on the task once back online', async () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(taskId, 'Call the bank', 'ready')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');
    await screen.findByRole('link', { name: 'Call the bank' });

    await act(async () => server.connectionEvents.change(false));
    await user.press(screen.getByRole('link', { name: 'Call the bank' }));
    await user.type(await screen.findByLabelText('Title'), ' today');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    server.refuse('saveTask', 'taskLocked');
    await act(async () => server.connectionEvents.change(true));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await user.press(await screen.findByRole('link', { name: 'Call the bank today' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This task was made Done, Canceled, or Archived elsewhere, so it cannot be edited. ' +
        'Your changes are not saved.'
    );
    expect(screen.getByLabelText('Title')).toHaveDisplayValue('Call the bank today');
    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Call the bank']);
  });

  it('shows each refused step save with its own message, and removes the message once the server accepts the next save', async () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(taskId, 'Clean kitchen', 'ready')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${taskId}`);
    const title = await screen.findByLabelText('Title');

    server.refuse('saveTask', 'repeatedStep');
    await user.type(title, ' now');
    await act(() => jest.advanceTimersByTimeAsync(1500));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server rejected these steps because one appears twice. Your changes are not saved.'
    );
    expect(screen.getByText('Not saved.')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Clean kitchen now');

    server.accept('saveTask');
    await user.type(title, '!');
    await act(() => jest.advanceTimersByTimeAsync(1500));

    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Clean kitchen now!']);

    server.refuse('saveTask', 'stepTooLong');
    await user.type(title, '?');
    await act(() => jest.advanceTimersByTimeAsync(1500));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A step can be at most 24 hours. Shorten the step to save again.'
    );
    expect(title).toHaveDisplayValue('Clean kitchen now!?');

    server.accept('saveTask');
    await user.type(title, ' soon');
    await act(() => jest.advanceTimersByTimeAsync(1500));

    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(server.taskApi.tasks.map(task => task.title)).toEqual(['Clean kitchen now!? soon']);
  });

  it('keeps a step done, with the refusal of its time spent, also after the app opens again', async () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(taskId, 'Clean kitchen', 'ready')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${taskId}`);
    await screen.findByLabelText('Title');

    server.refuse('markStepDone', 'timeSpentTooLong');
    await user.press(screen.getByRole('checkbox', { name: 'Mark Clean kitchen done' }));
    await user.press(screen.getByRole('button', { name: 'Mark done' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server rejected this time spent. Enter a shorter time.'
    );
    expect(screen.getByRole('checkbox', { name: 'Clean kitchen done' })).toBeChecked();

    await screen.unmount();
    await openSignedInScreens(createDeviceAppClients(database, server), `/tasks/${taskId}`);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server rejected this time spent. Enter a shorter time.'
    );
    expect(screen.getByRole('checkbox', { name: 'Clean kitchen done' })).toBeChecked();
  });

  it('opens a task from the device while the server fails to send it', async () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const server = new DeviceServerFake({
      tasks: [toOneStepTask(taskId, 'Renew passport', 'ready')],
    });
    const database = await openDeviceDatabase();
    await openSignedInScreens(createDeviceAppClients(database, server), '/tasks');

    server.fail('getTask');
    await user.press(await screen.findByRole('link', { name: 'Renew passport' }));

    expect(await screen.findByLabelText('Title')).toHaveDisplayValue('Renew passport');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
