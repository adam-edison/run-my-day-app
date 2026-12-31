import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import {
  createRoutineClients,
  getAddOpener,
  openAddPicker,
  toRoutine,
} from '../../_fixtures/routine/routine-editor';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the routine editor after an expired session', () => {
  it('restores the typed name and task title after signing in again, and saves the name', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const session = new SessionFake('signed-in');
    const authentication = new AuthenticationFake([credentials]);
    const routine = toRoutine('morning', 'Morning', []);
    const { clients, routineApi } = createRoutineClients([routine], [], {
      authentication,
      session,
    });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openSignedInScreens(clients, '/routines/morning');
    await user.type(await screen.findByDisplayValue('Morning'), ' stretch');
    await user.type(await openAddPicker(user), 'Vitamins');
    expect(routineApi.savedRequests).toEqual([]);

    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByDisplayValue('Morning stretch')).toBeOnTheScreen();
    expect(
      within(getAddOpener()).getByText('Add a task, routine, or view, Vitamins')
    ).toBeOnTheScreen();
    expect(await openAddPicker(user)).toHaveDisplayValue('Vitamins');
    expect(screen).toHavePathname('/routines/morning');
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(routineApi.savedRequests.at(-1)?.name).toBe('Morning stretch');
  });

  it('keeps nothing after a chosen sign-out elsewhere, so the routine opens unchanged', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const session = new SessionFake('signed-in');
    const authentication = new AuthenticationFake([credentials]);
    const routine = toRoutine('morning', 'Morning', []);
    const { clients } = createRoutineClients([routine], [], { authentication, session });
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openSignedInScreens(clients, '/routines/morning');
    await user.type(await screen.findByDisplayValue('Morning'), ' stretch');
    await user.type(await openAddPicker(user), 'Vitamins');

    clients.rememberedSignIn.remove();
    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByText('Nothing is planned today.')).toBeOnTheScreen();
    expect(screen).toHavePathname('/');
    await user.press(await screen.findByRole('tab', { name: 'Plan' }));
    await user.press(await screen.findByRole('tab', { name: /^Routines/ }));
    await user.press(await screen.findByLabelText('Morning'));
    expect(await screen.findByDisplayValue('Morning')).toBeOnTheScreen();
    expect(within(getAddOpener()).getByText('Add a task, routine, or view')).toBeOnTheScreen();
  });
});
