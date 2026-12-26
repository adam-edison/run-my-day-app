import { act, screen, userEvent } from '@testing-library/react-native';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { DeviceServerFake } from '../../_fakes/device-data/device-server.fake';
import { TaskCommentApiFake } from '../../_fakes/task-comment/task-comment-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { watchAppState } from '../../_fixtures/app-state';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { createDeviceAppClients } from '../../_fixtures/device-data/device-app-clients';
import { openDeviceDatabase } from '../../_fixtures/device-data/device-database';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('the Notes page and the Notes row of the task editor', () => {
  it('shows the title of the task, and the row follows the first line of the notes, the comment count, and Undo', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix the sink', 'ready')]);
    const taskCommentApi = new TaskCommentApiFake([]);
    await openTasks(createAppClientsFake({ taskApi, taskCommentApi }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Notes, None, 0 comments' }));
    expect(screen).toHavePathname(`/tasks/${taskId}/notes`);
    expect(screen.getByText('Fix the sink')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Notes and comments' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Notes' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Comments' })).toBeOnTheScreen();
    expect(screen.getByText('No comments yet.')).toBeOnTheScreen();

    await user.type(screen.getByPlaceholderText('Write notes in Markdown'), 'New valve\nPlumber');
    await user.press(screen.getByRole('button', { name: 'Add comment' }));
    await user.type(screen.getByLabelText('New comment'), 'Ordered');
    await act(() => jest.advanceTimersByTimeAsync(3000));
    expect(screen.queryByRole('button', { name: /^(Edit|Save)/ })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Back to the task' }));

    expect(
      await screen.findByRole('button', { name: 'Notes, New valve, 1 comment' })
    ).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.notes)).toEqual(['New valve\nPlumber']);
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('button', { name: 'Notes, None, 1 comment' })).toBeOnTheScreen();
  });

  it('shows open notes as formatted text when the task is completed on another device', async () => {
    const task = {
      ...toOneStepTask(taskId, 'Fix the sink', 'ready'),
      notes: 'Turn the **water** off',
    };
    const sendAppState = watchAppState();
    const server = new DeviceServerFake({ tasks: [task] });
    const clients = createDeviceAppClients(await openDeviceDatabase(), server);
    await openSignedInScreens(clients, `/tasks/${taskId}/notes`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('region', { name: 'Notes' }));
    expect(screen.getByPlaceholderText('Write notes in Markdown')).toBeOnTheScreen();

    await server.taskApi.completeTask({ id: taskId });
    await sendAppState('background');
    await sendAppState('active');
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(await screen.findByRole('region', { name: 'Notes' })).toHaveTextContent(
      'Turn the water off'
    );
    expect(screen.queryByPlaceholderText('Write notes in Markdown')).toBeNull();
  });

  it('keeps an empty title and its notes when the user signs in again on the Notes page', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const session = new SessionFake('signed-in');
    const authentication = new AuthenticationFake([credentials]);
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Fix the sink', 'ready')]);
    const clients = createAppClientsFake({ authentication, session, taskApi });
    await openSignedInScreens(clients, `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.clear(await screen.findByLabelText('Title'));
    expect(screen.getByText('Enter a title.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: /^Notes, / }));
    await user.type(screen.getByPlaceholderText('Write notes in Markdown'), 'Turn the water off');

    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByRole('region', { name: 'Notes' })).toHaveTextContent(
      'Turn the water off'
    );
    await user.press(screen.getByRole('button', { name: 'Back to the task' }));
    expect(await screen.findByLabelText('Title')).toHaveDisplayValue('');
    expect(screen.getByText('Enter a title.')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Fix the sink']);
  });
});
