import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

const task = {
  id: 'a',
  createdAt: '2026-12-10T10:00:00.000Z',
  lastCompletedAt: null,
  completionCount: 0,
  status: 'ready' as const,
  priority: 'none' as const,
  notes: '',
  due: null,
  repeat: null,
  title: 'Fix sink',
  groups: [],
  steps: [
    {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Fix sink',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    },
  ],
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('starting a comment on the notes page', () => {
  it('starts a separate, empty comment with each press of Add comment', async () => {
    const taskCommentApi = new TaskCommentApiFake([]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), 'First call');
    await act(() => jest.advanceTimersByTimeAsync(3000));
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(screen.getByLabelText('New comment')).toHaveProp('value', '');
    await user.type(screen.getByLabelText('New comment'), 'Second call');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'Second call' }, { text: 'First call' }],
    });
  });

  it('drops a new comment that is left empty', async () => {
    const taskCommentApi = new TaskCommentApiFake([]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), '   ');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.getByText('No comments yet.')).toBeOnTheScreen();
    expect(await taskCommentApi.listComments()).toMatchObject({ comments: [] });
  });
});
