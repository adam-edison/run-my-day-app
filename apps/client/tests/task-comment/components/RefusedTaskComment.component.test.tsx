import { act, screen, userEvent } from '@testing-library/react-native';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { RefusingTaskCommentApiFake } from '../../_fakes/task-comment/refusing-task-comment-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };

describe('a comment that the server refuses', () => {
  it('stays in its box with the reason when its task was completed on another device', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix the sink', 'ready')]);
    const taskCommentApi = new RefusingTaskCommentApiFake([]);
    taskCommentApi.rejection = 'taskLocked';
    const clients = createAppClientsFake({ taskApi, taskCommentApi });
    await openTasks(clients, `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), 'Valve replaced', { skipBlur: true });
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(
      screen.getByText(
        'This task is now Done, Canceled, or Archived, so its comments cannot change.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('New comment')).toHaveDisplayValue('Valve replaced');
  });

  it('is changed on the server after an expired session, once the user signs in again', async () => {
    const session = new SessionFake('signed-in');
    const authentication = new AuthenticationFake([credentials]);
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix the sink', 'ready')]);
    const taskCommentApi = new RefusingTaskCommentApiFake([
      {
        id: '11111111-1111-4111-8111-111111111111',
        createdAt: '2026-12-03T15:00:00.000Z',
        text: 'The valve is worn',
      },
    ]);
    const clients = createAppClientsFake({ authentication, session, taskApi, taskCommentApi });
    await openSignedInScreens(clients, `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('region', { name: 'Comment of Dec 3' }));
    taskCommentApi.rejection = 'unauthorized';
    await user.type(screen.getByLabelText('Comment of Dec 3'), ' out', { skipBlur: true });
    await act(() => jest.advanceTimersByTimeAsync(3000));

    await act(async () => session.publish('signed-out'));
    taskCommentApi.rejection = undefined;
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'The valve is worn out' }],
    });
  });

  it('is added once after an expired session, once the user signs in again', async () => {
    const session = new SessionFake('signed-in');
    const authentication = new AuthenticationFake([credentials]);
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix the sink', 'ready')]);
    const taskCommentApi = new RefusingTaskCommentApiFake([]);
    const clients = createAppClientsFake({ authentication, session, taskApi, taskCommentApi });
    await openSignedInScreens(clients, `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Add comment' }));
    taskCommentApi.rejection = 'unauthorized';
    await user.type(screen.getByLabelText('New comment'), 'Bought a valve', { skipBlur: true });
    await act(() => jest.advanceTimersByTimeAsync(3000));

    await act(async () => session.publish('signed-out'));
    taskCommentApi.rejection = undefined;
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));
    await act(() => jest.advanceTimersByTimeAsync(3000));

    expect(await taskCommentApi.listComments()).toMatchObject({
      comments: [{ text: 'Bought a valve' }],
    });
  });
});
