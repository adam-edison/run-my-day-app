import { act, screen, userEvent, within } from '@testing-library/react-native';
import { Image } from 'react-native';

import { SlowTaskCommentAddApiFake } from '../../_fakes/task-comment/slow-task-comment-add-api.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { ImagePickerFake } from '../../_fakes/task-image/image-picker.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAppAgain } from '../../_fixtures/routine-run/timed-run';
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
const message = 'Your comment is not saved yet. Trying again…';

describe('a new comment whose box is still open', () => {
  it('takes a chosen image at its end after its text is saved, and stays one comment', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix the sink', 'ready')]);
    const taskCommentApi = new TaskCommentApiFake([]);
    const image = new File(['png'], 'valve.png', { type: 'image/png' });
    const imagePicker = new ImagePickerFake([image]);
    const clients = createAppClientsFake({ taskApi, taskCommentApi, imagePicker });
    await openTasks(clients, `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), 'The new valve', { skipBlur: true });
    await act(() => jest.advanceTimersByTimeAsync(3000));
    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'The new valve' }],
    });

    await user.press(screen.getByRole('button', { name: 'Add image to the comment' }));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [
        { text: 'The new valve\n\n![valve](/api/images/00000000-0000-4000-9000-000000000001)' },
      ],
    });
  });

  it('keeps all of its text when the app opens again', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix the sink', 'ready')]);
    const taskCommentApi = new TaskCommentApiFake([]);
    const clients = createAppClientsFake({ taskApi, taskCommentApi });
    await openTasks(clients, `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), 'The valve is worn', { skipBlur: true });
    await act(() => jest.advanceTimersByTimeAsync(3000));

    await openAppAgain(clients, `/tasks/${taskId}/notes`);

    const comments = (await screen.findAllByLabelText('Comments'))[0]!;
    expect(within(comments).getAllByText('The valve is worn')).toHaveLength(1);
    expect(within(comments).getAllByRole('button', { name: 'Delete comment' })).toHaveLength(1);
  });

  it('keeps the message that it is not saved on the screen during each new try, until it is saved', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix the sink', 'ready')]);
    const taskCommentApi = new SlowTaskCommentAddApiFake();
    const clients = createAppClientsFake({ taskApi, taskCommentApi });
    await openTasks(clients, `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), 'The new valve', { skipBlur: true });
    await act(() => jest.advanceTimersByTimeAsync(3000));
    expect(screen.getByText(message)).toBeOnTheScreen();
    const firstAddCount = taskCommentApi.addCount;

    for (let elapsed = 0; elapsed < 8000; elapsed += 100) {
      await act(() => jest.advanceTimersByTimeAsync(100));
      expect(screen.getByText(message)).toBeOnTheScreen();
    }
    expect(taskCommentApi.addCount).toBeGreaterThan(firstAddCount);

    taskCommentApi.isFailing = false;
    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(screen.queryByText(message)).toBeNull();
    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'The new valve' }],
    });
  });
});
