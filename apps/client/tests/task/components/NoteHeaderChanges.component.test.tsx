import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';
import { Image } from 'react-native';

import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { ImagePickerFake } from '../../_fakes/task-image/image-picker.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { readNotesTexts } from '../../_fixtures/task/notes-text';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => success(800, 600));
});

afterEach(() => {
  jest.useRealTimers();
});

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

const sinkNotes = '## Parts\n\nWasher\n\n## Did not work\n\nTape around the pipe.';

describe('headers of a task after a change', () => {
  it('expands every header of the notes after an edit, and leaves a collapsed comment as it is', async () => {
    const taskApi = new TaskApiFake([
      { ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes: sinkNotes },
    ]);
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: '## Plumber\n\nThe valve is worn.',
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Plumber' }));
    await user.press(screen.getByRole('button', { name: 'Collapse all headers of the notes' }));
    await user.press(screen.getByRole('region', { name: 'Notes' }));
    const field = screen.getByPlaceholderText('Write notes in Markdown');

    await fireEvent(field, 'focus');
    await fireEvent.changeText(field, `## Tools\n\nWrench\n\n${sinkNotes}`);
    await fireEvent(field, 'blur');

    expect(readNotesTexts()).toEqual([
      'Tools',
      'Wrench',
      'Parts',
      'Washer',
      'Did not work',
      'Tape around the pipe.',
    ]);
    expect(screen.getByRole('button', { name: 'Plumber' })).toBeCollapsed();
  });

  it('expands every header of the notes when an image is added', async () => {
    const taskApi = new TaskApiFake([
      { ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes: sinkNotes },
    ]);
    const image = new File(['jpeg'], 'old-tape.jpg', { type: 'image/jpeg' });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(createAppClientsFake({ taskApi, imagePicker }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(
      await screen.findByRole('button', { name: 'Collapse all headers of the notes' })
    );
    await user.press(screen.getByRole('button', { name: 'Add image' }));
    await act(() => jest.advanceTimersByTimeAsync(5000));

    expect(screen.getByLabelText('old-tape')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Did not work' })).toBeExpanded();
    expect(screen.getByRole('button', { name: 'Parts' })).toBeExpanded();
  });

  it('keeps the room of a loaded image after an edit, while the image loads again', async () => {
    const notes = '![trap](/api/images/0b6d2f8e-4a1c-4c2e-9f61-3d8a2b7c9e10)\n\nWasher';
    const taskApi = new TaskApiFake([{ ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes }]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    expect(await screen.findByLabelText('trap')).toHaveStyle({ aspectRatio: 800 / 600 });
    jest.spyOn(Image, 'getSize').mockImplementation(() => undefined);

    await user.press(screen.getByText('Washer'));
    const field = screen.getByPlaceholderText('Write notes in Markdown');
    await fireEvent(field, 'focus');
    await fireEvent(field, 'blur');

    expect(screen.getByLabelText('trap')).toHaveStyle({ aspectRatio: 800 / 600 });
  });

  it('keeps a header collapsed on the task page, shows a header from another device expanded, and expands every header after leaving the task', async () => {
    const task = { ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes: sinkNotes };
    const sendAppState = watchAppState();
    const server = new DeviceServerFake({ tasks: [task] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('link', { name: 'Fix sink' }));
    await user.press(await screen.findByRole('button', { name: /^Notes, / }));
    await user.press(await screen.findByRole('button', { name: 'Did not work' }));

    await user.press(screen.getByRole('button', { name: 'Back to the task' }));
    await user.press(await screen.findByRole('button', { name: /^Notes, / }));
    expect(screen.queryByText('Tape around the pipe.')).toBeNull();

    await server.taskApi.saveTask({
      id: taskId,
      notes: `## Tools\n\nWrench\n\n${sinkNotes}`,
      editEventId: null,
    });
    await sendAppState('background');
    await sendAppState('active');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(await screen.findByRole('button', { name: 'Tools' })).toBeExpanded();
    expect(screen.getByRole('button', { name: 'Did not work' })).toBeCollapsed();

    await user.press(screen.getByRole('button', { name: 'Back to the task' }));
    await user.press(await screen.findByRole('button', { name: 'Back to tasks' }));
    await user.press(await screen.findByRole('link', { name: 'Fix sink' }));
    await user.press(await screen.findByRole('button', { name: /^Notes, / }));
    expect(await screen.findByRole('button', { name: 'Did not work' })).toBeExpanded();
  });

  it('expands a header that arrives from another device while the notes are open for editing', async () => {
    const task = { ...toOneStepTask(taskId, 'Fix sink', 'ready'), notes: sinkNotes };
    const sendAppState = watchAppState();
    const server = new DeviceServerFake({ tasks: [task] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('region', { name: 'Notes' }));
    const field = screen.getByPlaceholderText('Write notes in Markdown');
    await fireEvent(field, 'focus');

    const notes = `## Tools\n\nWrench\n\n${sinkNotes}`;
    await server.taskApi.saveTask({ id: taskId, notes, editEventId: null });
    await sendAppState('background');
    await sendAppState('active');
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(field).toHaveDisplayValue(notes);
    await fireEvent(field, 'blur');

    expect(screen.getByRole('button', { name: 'Tools' })).toBeExpanded();
    expect(screen.getByText('Wrench')).toBeOnTheScreen();
  });

  it('shows a comment that you just wrote with its header expanded', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix sink', 'ready')]);
    const taskCommentApi = new TaskCommentApiFake([]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), '## Plumber\n\nThe valve is worn.');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.getByRole('button', { name: 'Plumber' })).toBeExpanded();
    expect(screen.getByText('The valve is worn.')).toBeOnTheScreen();
  });
});
