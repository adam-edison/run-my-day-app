import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { UnconfirmedTaskCommentAddApiFake } from '../../_fakes/task-comment/unconfirmed-task-comment-add-api.fake';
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

describe('task comments on the notes page', () => {
  it('saves a new comment as the user types, above the older comment, without a Save button', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Plumber says the valve is worn',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Plumber says the valve is worn');

    await user.press(screen.getByRole('button', { name: 'Add comment' }));
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    await user.type(screen.getByLabelText('New comment'), 'Bought a new valve');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    const comments = screen.getAllByLabelText('Comments')[0]!;
    expect(within(comments).getAllByText(/valve/)).toHaveLength(2);
    expect(within(comments).getAllByText(/valve/)[0]).toHaveTextContent('Bought a new valve');
    expect(within(comments).getByText('Dec 18')).toBeOnTheScreen();
    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'Bought a new valve' }, { text: 'Plumber says the valve is worn' }],
    });
  });

  it('shows a comment written on January 1 without its year at 1:00 on that day', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2027-01-01T05:30:00.000Z',
        text: 'Happy new year',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    const clock = new ClockClientFake(new Date('2027-01-01T06:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi, clock }), '/tasks/a/notes');

    expect(await screen.findByText('Happy new year')).toBeOnTheScreen();
    expect(screen.getByText('Jan 1')).toBeOnTheScreen();
  });

  it('edits a pressed comment in place, saves it as the user types, and keeps its date', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Plumber says the valve is worn',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('region', { name: 'Comment of Dec 3' }));
    await user.type(screen.getByLabelText('Comment of Dec 3'), ', call back');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.getByText('Plumber says the valve is worn, call back')).toBeOnTheScreen();
    expect(screen.getByText('Dec 3')).toBeOnTheScreen();
    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'Plumber says the valve is worn, call back' }],
    });
  });

  it('brings back the saved text of a comment that is left empty', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Plumber says the valve is worn',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('region', { name: 'Comment of Dec 3' }));
    await user.clear(screen.getByLabelText('Comment of Dec 3'));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(screen.getByText('Plumber says the valve is worn')).toBeOnTheScreen();
    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'Plumber says the valve is worn' }],
    });
  });

  it('keeps the typed edit and names the problem when the comment was deleted elsewhere', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Plumber says the valve is worn',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('region', { name: 'Comment of Dec 3' }));
    await taskCommentApi.deleteComment({
      taskId: 'a',
      editEventId: null,
      id: '11111111-1111-4111-8111-111111111111',
    });
    await user.type(screen.getByLabelText('Comment of Dec 3'), ', call back');
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(
      screen.getByText('This task or comment could not be found, so your comment is not saved.')
    ).toBeOnTheScreen();
    expect(screen.getByText('Plumber says the valve is worn, call back')).toBeOnTheScreen();
  });

  it('keeps a comment on Cancel and deletes it only when Delete is confirmed', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Bought a new valve',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Delete comment' }));
    expect(screen.getByText('Delete this comment?')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Bought a new valve')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete comment' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No comments yet.')).toBeOnTheScreen();
    expect(screen.queryByText('Bought a new valve')).not.toBeOnTheScreen();
  });

  it('shows a message at the top while a comment is not saved, and saves it once', async () => {
    const taskCommentApi = new UnconfirmedTaskCommentAddApiFake();
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), 'Called the plumber');

    expect(
      await screen.findByText('Your comment is not saved yet. Trying again…')
    ).toBeOnTheScreen();
    expect(screen.getByText('Fix sink')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(60_000));

    expect(screen.queryByText('Your comment is not saved yet. Trying again…')).toBeNull();
    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'Called the plumber' }],
    });
  });

  it('shows the comments of a Done task with no controls to change them', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Valve ordered, arrives Friday',
      },
    ]);
    const taskApi = new TaskApiFake([{ ...task, status: 'done' as const }]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a/notes');

    expect(await screen.findByText('Valve ordered, arrives Friday')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Add comment' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add image to the comment' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete comment' })).toBeNull();
  });
});
