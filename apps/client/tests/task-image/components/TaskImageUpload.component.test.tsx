import { act, userEvent } from '@testing-library/react-native';
import { screen, within } from 'expo-router/testing-library';
import { Image } from 'react-native';

import { ImagePickerFake } from '../../_fakes/task-image/image-picker.fake';
import { TaskImageApiFake } from '../../_fakes/task-image/task-image-api.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => success(800, 600));
});

afterEach(() => {
  jest.useRealTimers();
});

describe('images in task notes and comments', () => {
  it('uploads a chosen JPEG, adds it to the end of the notes, and shows it in the formatted notes', async () => {
    const oneStepTask = toOneStepTask('a', 'Fix the bike light', 'ready');
    const step = { ...oneStepTask.steps[0]!, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' };
    const task = { ...oneStepTask, notes: 'Old light', steps: [step] };
    const taskApi = new TaskApiFake([task]);
    const taskImageApi = new TaskImageApiFake();
    const image = new File(['jpeg'], 'bike-light.jpg', { type: 'image/jpeg' });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(createAppClientsFake({ taskApi, taskImageApi, imagePicker }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add image' }));
    await act(() => jest.advanceTimersByTimeAsync(5000));

    expect(taskImageApi.uploads).toEqual([{ taskId: 'a', image }]);
    expect(taskApi.tasks.map(saved => saved.notes)).toEqual([
      'Old light\n\n![bike-light](/api/images/00000000-0000-4000-9000-000000000001)',
    ]);
    const notes = screen.getByRole('region', { name: 'Notes' });
    expect(within(notes).getByLabelText('bike-light')).toHaveProp('source', {
      uri: '/api/images/00000000-0000-4000-9000-000000000001',
    });
  });

  it('brings an image back with Undo after its line is removed from the notes', async () => {
    const task = {
      ...toOneStepTask('7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', 'Fix the bike light', 'ready'),
      notes: 'Old light\n\n![bike-light](/api/images/00000000-0000-4000-9000-000000000001)',
    };
    const taskApi = new TaskApiFake([task]);
    const clients = createAppClientsFake({ taskApi });
    await openTasks(clients, '/tasks/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('region', { name: 'Notes' }));
    await user.clear(screen.getByPlaceholderText('Write notes in Markdown'));
    await user.type(screen.getByPlaceholderText('Write notes in Markdown'), 'Old light');
    await act(() => jest.advanceTimersByTimeAsync(5000));
    const notesWithoutImage = taskApi.tasks.map(saved => saved.notes);
    const shownNotes = within(screen.getByRole('region', { name: 'Notes' }));
    const imageAfterRemoval = shownNotes.queryByLabelText('bike-light');
    await user.press(screen.getByRole('button', { name: 'Back to the task' }));
    await user.press(await screen.findByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(5000));
    await user.press(screen.getByRole('button', { name: /^Notes, / }));

    expect(notesWithoutImage).toEqual(['Old light']);
    expect(imageAfterRemoval).toBeNull();
    expect(taskApi.tasks.map(saved => saved.notes)).toEqual([
      'Old light\n\n![bike-light](/api/images/00000000-0000-4000-9000-000000000001)',
    ]);
    const notes = await screen.findByRole('region', { name: 'Notes' });
    expect(within(notes).getByLabelText('bike-light')).toHaveProp('source', {
      uri: '/api/images/00000000-0000-4000-9000-000000000001',
    });
  });

  it('shows "This image is larger than 20 MB." for a larger image and uploads nothing', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Fix the bike light', 'ready')]);
    const taskImageApi = new TaskImageApiFake();
    const image = new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'large.jpg', {
      type: 'image/jpeg',
    });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(createAppClientsFake({ taskApi, taskImageApi, imagePicker }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add image' }));

    expect(await screen.findByText('This image is larger than 20 MB.')).toBeOnTheScreen();
    expect(taskImageApi.uploads).toEqual([]);
  });

  it('shows the locked message when the task was made Done elsewhere, and keeps the notes', async () => {
    const task = { ...toOneStepTask('a', 'Fix the bike light', 'ready'), notes: 'Old light' };
    const taskApi = new TaskApiFake([task]);
    const taskImageApi = new TaskImageApiFake([{ type: 'rejected', rejection: 'taskLocked' }]);
    const image = new File(['jpeg'], 'bike-light.jpg', { type: 'image/jpeg' });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(createAppClientsFake({ taskApi, taskImageApi, imagePicker }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add image' }));

    expect(
      await screen.findByText(
        'This task is now Done, Canceled, or Archived, so images cannot be added.'
      )
    ).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.notes)).toEqual(['Old light']);
  });

  it('shows no button for images on the notes page of a Done task', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Fix the bike light', 'done')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a/notes');

    expect(await screen.findByText('No notes')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add image' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add image to the comment' })).toBeNull();
  });

  it('adds a chosen PNG to a new comment, saves it, and shows it formatted', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Fix the bike light', 'ready')]);
    const taskCommentApi = new TaskCommentApiFake([]);
    const image = new File(['png'], 'new-battery.png', { type: 'image/png' });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(
      createAppClientsFake({ taskApi, taskCommentApi, imagePicker }),
      '/tasks/a/notes'
    );
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add image to the comment' }));
    await act(() => jest.advanceTimersByTimeAsync(5000));

    const comments = screen.getAllByLabelText('Comments')[0]!;
    expect(within(comments).getByLabelText('new-battery')).toHaveProp('source', {
      uri: '/api/images/00000000-0000-4000-9000-000000000001',
    });
    expect(await taskCommentApi.listComments()).toMatchObject({
      type: 'loaded',
      comments: [{ text: '![new-battery](/api/images/00000000-0000-4000-9000-000000000001)' }],
    });
  });
});
