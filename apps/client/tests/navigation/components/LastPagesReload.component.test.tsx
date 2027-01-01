import { act, screen, userEvent } from '@testing-library/react-native';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { pressArea } from '../../_fixtures/press-area';
import { reloadAt } from '../../_fixtures/reload-app';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the last page after a reload', () => {
  it('shows the step when you press Plan, and the arrow shows its task and then Tasks', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients);
    const user = userEvent.setup();
    await user.press(await screen.findByRole('link', { name: 'Workout' }));
    await user.press(await screen.findByRole('button', { name: 'Settings of Step 1' }));
    await pressArea('Music');

    await reloadAt(clients, '/library');
    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks/a/steps/a-step-0');

    await user.press(await screen.findByRole('button', { name: 'Back to the task' }));
    expect(screen).toHavePathname('/tasks/a');

    await user.press(await screen.findByRole('button', { name: 'Back to tasks' }));
    expect(screen).toHavePathname('/tasks');
  });

  it('shows the task and not Tasks when you open a step by its address, go to Music, and press the arrow', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients, '/tasks/a/steps/a-step-0');
    await pressArea('Music');
    await pressArea('Plan');
    expect(screen).toHavePathname('/tasks/a/steps/a-step-0');

    const user = userEvent.setup();
    await user.press(await screen.findByRole('button', { name: 'Back to the task' }));

    expect(screen).toHavePathname('/tasks/a');
  });

  it('shows Routines when you reload on a routine and press Plan', async () => {
    const { clients } = createRoutineClients([toRoutine('r', 'Morning', [])], []);
    await openTasks(clients, '/routines');
    await userEvent.setup().press(await screen.findByRole('link', { name: /^Morning/ }));

    await reloadAt(clients, '/routines/r');
    await pressArea('Plan');

    expect(screen).toHavePathname('/routines');
  });

  it('shows Tasks when you sign out and press Plan after the next sign-in', async () => {
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])]);
    await openTasks(clients);
    await userEvent.setup().press(await screen.findByRole('link', { name: 'Workout' }));
    await pressArea('Music');
    await screen.unmount();

    clients.authenticationEffects.afterSignOut();
    await openTasks(clients, '/library');
    await pressArea('Plan');

    expect(screen).toHavePathname('/tasks');
  });

  it('shows the task again after the session ends and you sign in again', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const session = new SessionFake('signed-in');
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])], {
      authentication: new AuthenticationFake([credentials]),
      session,
    });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/tasks/a');
    await screen.findByDisplayValue('Workout');
    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));
    await screen.findByLabelText('Areas');

    await pressArea('Music');
    await pressArea('Plan');

    expect(screen).toHavePathname('/tasks/a');
  });

  it('shows Tasks when you sign out elsewhere, sign in again, and press Plan', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const session = new SessionFake('signed-in', 'Ada', 'ada');
    const { clients } = createRoutineClients([], [toTask('a', 'Workout', [5])], {
      authentication: new AuthenticationFake([credentials]),
      session,
    });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/tasks/a');
    await screen.findByDisplayValue('Workout');

    clients.rememberedSignIn.remove();
    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in', 'ada'));
    await screen.findByLabelText('Areas');
    await pressArea('Plan');

    expect(screen).toHavePathname('/tasks');
  });
});
