import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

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

describe('task comments in the task editor', () => {
  it('lists saved comments with their dates and adds a new comment on top with Add comment', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Plumber says the valve is worn',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('New comment'), 'Bought a new valve');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByText('Bought a new valve')).toBeOnTheScreen();
    expect(screen.getAllByText(/^(\d+ Dec|.*valve.*)$/).map(text => text.props.children)).toEqual([
      '18 Dec',
      'Bought a new valve',
      '3 Dec',
      'Plumber says the valve is worn',
    ]);
    expect(screen.getByLabelText('New comment')).toHaveProp('value', '');
  });

  it('shows "Enter a comment." for an empty comment and adds nothing', async () => {
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('New comment'), '   ');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(screen.getByText('Enter a comment.')).toBeOnTheScreen();
    expect(screen.getByText('No comments yet.')).toBeOnTheScreen();
  });

  it('saves an edited comment, and keeps the saved text after Cancel or an empty edit', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Plumber says the valve is worn',
      },
    ]);
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Edit comment' }));
    await user.clear(screen.getByLabelText('Comment text'));
    await user.press(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Enter a comment.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Plumber says the valve is worn')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Edit comment' }));
    await user.clear(screen.getByLabelText('Comment text'));
    await user.type(screen.getByLabelText('Comment text'), 'Plumber says the valve is old');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Plumber says the valve is old')).toBeOnTheScreen();
    expect(screen.getByText('3 Dec')).toBeOnTheScreen();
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
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Edit comment' }));
    await user.type(screen.getByLabelText('Comment text'), ', call back');
    await taskCommentApi.deleteComment({
      taskId: 'a',
      editEventId: null,
      id: '11111111-1111-4111-8111-111111111111',
    });
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('This task or comment could not be found.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Comment text')).toHaveProp(
      'value',
      'Plumber says the valve is worn, call back'
    );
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
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Delete comment' }));
    expect(screen.getByText('Delete this comment?')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Bought a new valve')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Delete comment' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No comments yet.')).toBeOnTheScreen();
    expect(screen.queryByText('Bought a new valve')).not.toBeOnTheScreen();
  });

  it('keeps the typed comment when an add is not confirmed, and adds it once on Try again', async () => {
    const taskCommentApi = new UnconfirmedTaskCommentAddApiFake();
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('New comment'), 'Called the plumber');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByText('The server did not confirm this comment.')).toBeOnTheScreen();
    expect(screen.getByLabelText('New comment')).toHaveProp('value', 'Called the plumber');

    await user.press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Called the plumber')).toBeOnTheScreen();
    expect(screen.getByLabelText('New comment')).toHaveProp('value', '');
    expect(await taskCommentApi.listComments()).toEqual({
      type: 'loaded',
      comments: [
        {
          id: '00000000-0000-4000-8000-000000000001',
          createdAt: '2026-12-18T06:00:00.000Z',
          text: 'Called the plumber',
        },
      ],
    });
  });

  it('shows the comments of a Done task and turns off their changes', async () => {
    const taskCommentApi = new TaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'Valve ordered, arrives Friday',
      },
    ]);
    const taskApi = new TaskApiFake([{ ...task, status: 'done' as const }]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');

    expect(await screen.findByText('Valve ordered, arrives Friday')).toBeOnTheScreen();
    expect(screen.getByLabelText('New comment')).toHaveProp('editable', false);
    expect(screen.getByRole('button', { name: 'Edit comment' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete comment' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add comment' })).toBeDisabled();
  });
});
