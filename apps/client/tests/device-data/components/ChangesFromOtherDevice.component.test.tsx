import { act, screen, userEvent } from '@testing-library/react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';

const rentId = '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22';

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
