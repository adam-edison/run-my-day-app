import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import RootLayout from '../../src/app/_layout';
import { authenticationClient } from '../../src/authentication/authentication-client';
import * as rememberedSignIn from '../../src/authentication/remembered-sign-in';

jest.mock('../../src/authentication/authentication-client', () => ({
  authenticationClient: { useSession: jest.fn() },
}));
jest.mock('../../src/authentication/remembered-sign-in', () => ({
  isSaved: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
}));

interface SessionValidityCheck {
  data: object | null;
  isPending: boolean;
  error: { status?: number } | null;
}

const SIGNED_IN = { data: { user: {} }, isPending: false, error: null };
const SIGNED_OUT = { data: null, isPending: false, error: null };
const SESSION_ENDED = { data: null, isPending: false, error: { status: 401 } };
const CHECKING = { data: null, isPending: true, error: null };
const UNREACHABLE = { data: null, isPending: false, error: {} };
const UNREACHABLE_AFTER_SESSION = { data: { user: {} }, isPending: false, error: {} };

const routes = {
  _layout: RootLayout,
  index: () => <Text>Home screen</Text>,
  'sign-in': () => <Text>Sign-in screen</Text>,
  'create-account': () => <Text>Create account screen</Text>,
};

beforeEach(() => {
  jest.resetAllMocks();
});

async function openApp(validityCheck: SessionValidityCheck, isRemembered: boolean): Promise<void> {
  jest.mocked(authenticationClient.useSession).mockReturnValue(validityCheck as never);
  jest.mocked(rememberedSignIn.isSaved).mockReturnValue(isRemembered);
  await renderRouter(routes, { initialUrl: '/' });
}

describe('with a session', () => {
  it('shows the home screen', async () => {
    await openApp(SIGNED_IN, false);
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });

  it('remembers the sign-in', async () => {
    await openApp(SIGNED_IN, false);
    expect(rememberedSignIn.save).toHaveBeenCalled();
  });

  it('shows home at /sign-in', async () => {
    jest.mocked(authenticationClient.useSession).mockReturnValue(SIGNED_IN as never);
    await renderRouter(routes, { initialUrl: '/sign-in' });
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });
});

describe('with no session', () => {
  it('shows the sign-in screen', async () => {
    await openApp(SIGNED_OUT, true);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });

  it('forgets the sign-in', async () => {
    await openApp(SIGNED_OUT, true);
    expect(rememberedSignIn.remove).toHaveBeenCalled();
  });
});

describe('when the server ended the session', () => {
  it('shows the sign-in screen', async () => {
    await openApp(SESSION_ENDED, true);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });

  it('forgets the sign-in', async () => {
    await openApp(SESSION_ENDED, true);
    expect(rememberedSignIn.remove).toHaveBeenCalled();
  });
});

describe('when the session validity check is running', () => {
  it('shows home with a remembered sign-in', async () => {
    await openApp(CHECKING, true);
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });

  it('shows sign-in without remembered sign-in', async () => {
    await openApp(CHECKING, false);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });

  it('keeps the remembered sign-in', async () => {
    await openApp(CHECKING, true);
    expect(rememberedSignIn.remove).not.toHaveBeenCalled();
  });
});

describe('when the server cannot be reached', () => {
  it('shows home with a remembered sign-in', async () => {
    await openApp(UNREACHABLE, true);
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });

  it('shows sign-in without remembered sign-in', async () => {
    await openApp(UNREACHABLE, false);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });

  it('keeps the remembered sign-in', async () => {
    await openApp(UNREACHABLE, true);
    expect(rememberedSignIn.remove).not.toHaveBeenCalled();
  });
});

describe('when a session validity check fails after an earlier session', () => {
  it('shows home with a remembered sign-in', async () => {
    await openApp(UNREACHABLE_AFTER_SESSION, true);
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });

  it('shows sign-in without remembered sign-in', async () => {
    await openApp(UNREACHABLE_AFTER_SESSION, false);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });
});
