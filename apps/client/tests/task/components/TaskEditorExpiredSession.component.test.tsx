import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { UnauthorizedOnceTaskSaveApiFake } from '../../_fakes/task/unauthorized-once-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';

describe('the task editor after an expired session', () => {
  it('saves the title change that the server refused with 401 after signing in again', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const session = new SessionFake('signed-in');
    const authentication = new AuthenticationFake([credentials]);
    const taskApi = new UnauthorizedOnceTaskSaveApiFake([
      {
        id: 'bank',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Call the bank',
        groups: [],
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Dial the number',
            estimateSeconds: 300,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'ready',
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ]);
    const clients = createAppClientsFake({ authentication, session, taskApi });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/tasks/bank');
    await user.type(await screen.findByDisplayValue('Call the bank'), ' today');
    expect(await screen.findByText('Not saved.', {}, { timeout: 3000 })).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Your session expired, so this change is not saved yet. Sign in again to save it.'
      )
    ).toBeOnTheScreen();

    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByDisplayValue('Call the bank today')).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks/bank');
    expect(await screen.findByText('All changes saved', {}, { timeout: 3000 })).toBeOnTheScreen();
    const loaded = await taskApi.getTask({ id: 'bank' }, new AbortController().signal);
    expect(loaded).toMatchObject({ type: 'loaded', task: { title: 'Call the bank today' } });
  });
});
