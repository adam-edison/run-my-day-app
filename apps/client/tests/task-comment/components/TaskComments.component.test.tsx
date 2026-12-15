import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskCommentAddApiFake } from '../../_fakes/task-comment/failing-task-comment-add-api.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

const task = {
  id: 'a',
  createdAt: '2026-12-10T10:00:00.000Z',
  status: 'ready' as const,
  priority: 'none' as const,
  due: null,
  repeat: null,
  title: 'Fix sink',
  steps: [
    {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      title: 'Fix sink',
      estimateSeconds: 300,
      status: 'ready' as const,
      timeSpentSeconds: null,
    },
  ],
};

describe('task comments in the task editor', () => {
  it('lists saved comments with their dates and adds a new comment on top', async () => {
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

    await user.press(await screen.findByRole('button', { name: 'Add comment' }));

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
    await user.clear(screen.getByLabelText('Edit comment'));
    await user.press(screen.getByRole('button', { name: 'Save comment' }));
    expect(screen.getByText('Enter a comment.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Plumber says the valve is worn')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Edit comment' }));
    await user.clear(screen.getByLabelText('Edit comment'));
    await user.type(screen.getByLabelText('Edit comment'), 'Plumber says the valve is old');
    await user.press(screen.getByRole('button', { name: 'Save comment' }));

    expect(await screen.findByText('Plumber says the valve is old')).toBeOnTheScreen();
    expect(screen.getByText('3 Dec')).toBeOnTheScreen();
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

  it('keeps the typed comment and says so when the server does not answer an add', async () => {
    const taskCommentApi = new FailingTaskCommentAddApiFake();
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('New comment'), 'Bought a new valve');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(
      await screen.findByText(
        'The server did not confirm the new comment. Open the task again to check.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('New comment')).toHaveProp('value', 'Bought a new valve');
  });

  it('adds a comment to a Done task', async () => {
    const taskApi = new TaskApiFake([{ ...task, status: 'done' as const }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('New comment'), 'Valve replaced');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByText('Valve replaced')).toBeOnTheScreen();
  });
});
