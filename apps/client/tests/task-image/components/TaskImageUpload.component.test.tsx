import { act, userEvent } from '@testing-library/react-native';
import { screen, within } from 'expo-router/testing-library';
import { Image } from 'react-native';

import { ImagePickerFake } from '../../_fakes/task-image/image-picker.fake';
import { TaskImageApiFake } from '../../_fakes/task-image/task-image-api.fake';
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
    await openTasks(createAppClientsFake({ taskApi, taskImageApi, imagePicker }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press((await screen.findAllByRole('button', { name: 'Add image' }))[0]!);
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

  it('shows "This image is larger than 20 MB." for a larger image and uploads nothing', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Fix the bike light', 'ready')]);
    const taskImageApi = new TaskImageApiFake();
    const image = new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'large.jpg', {
      type: 'image/jpeg',
    });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(createAppClientsFake({ taskApi, taskImageApi, imagePicker }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press((await screen.findAllByRole('button', { name: 'Add image' }))[0]!);

    expect(await screen.findByText('This image is larger than 20 MB.')).toBeOnTheScreen();
    expect(taskImageApi.uploads).toEqual([]);
  });

  it('hides "This image is larger than 20 MB." under the comment field once the task is Done', async () => {
    const oneStepTask = toOneStepTask('a', 'Fix the bike light', 'ready');
    const step = { ...oneStepTask.steps[0]!, id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' };
    const taskApi = new TaskApiFake([{ ...oneStepTask, steps: [step] }]);
    const image = new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'large.jpg', {
      type: 'image/jpeg',
    });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(createAppClientsFake({ taskApi, imagePicker }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press((await screen.findAllByRole('button', { name: 'Add image' })).at(-1)!);
    await screen.findByText('This image is larger than 20 MB.');

    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByRole('button', { name: 'Status, Done' });

    expect(screen.queryByText('This image is larger than 20 MB.')).toBeNull();
  });

  it('shows the locked message when the task was made Done elsewhere, and keeps the notes', async () => {
    const task = { ...toOneStepTask('a', 'Fix the bike light', 'ready'), notes: 'Old light' };
    const taskApi = new TaskApiFake([task]);
    const taskImageApi = new TaskImageApiFake([{ type: 'rejected', rejection: 'taskLocked' }]);
    const image = new File(['jpeg'], 'bike-light.jpg', { type: 'image/jpeg' });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(createAppClientsFake({ taskApi, taskImageApi, imagePicker }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press((await screen.findAllByRole('button', { name: 'Add image' }))[0]!);

    expect(
      await screen.findByText(
        'This task is now Done, Canceled, or Archived, so images cannot be added.'
      )
    ).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.notes)).toEqual(['Old light']);
  });

  it('shows no Add image button on a Done task', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Fix the bike light', 'done')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByText('Fix the bike light')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add image' })).toBeNull();
  });

  it('adds a chosen PNG to the end of the new comment', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Fix the bike light', 'ready')]);
    const image = new File(['png'], 'new-battery.png', { type: 'image/png' });
    const imagePicker = new ImagePickerFake([image]);
    await openTasks(createAppClientsFake({ taskApi, imagePicker }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const field = await screen.findByLabelText('New comment');

    await user.type(field, 'Bought this one');
    await user.press(screen.getAllByRole('button', { name: 'Add image' }).at(-1)!);

    expect(await screen.findByLabelText('New comment')).toHaveProp(
      'value',
      'Bought this one\n\n![new-battery](/api/images/00000000-0000-4000-9000-000000000001)'
    );
  });
});
