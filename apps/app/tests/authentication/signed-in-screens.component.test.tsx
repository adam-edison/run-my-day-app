import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import RootLayout from '../../src/app/_layout';
import { authenticationClient } from '../../src/authentication/authentication-client';
import {
  hasSignedInMark,
  removeSignedInMark,
  saveSignedInMark,
} from '../../src/authentication/signed-in-mark';

jest.mock('../../src/authentication/authentication-client', () => ({
  authenticationClient: { useSession: jest.fn() },
}));
jest.mock('../../src/authentication/signed-in-mark', () => ({
  hasSignedInMark: jest.fn(),
  saveSignedInMark: jest.fn(),
  removeSignedInMark: jest.fn(),
}));

interface SessionCheck {
  data: object | null;
  isPending: boolean;
  error: { status?: number } | null;
}

const SIGNED_IN: SessionCheck = { data: { user: {} }, isPending: false, error: null };
const SIGNED_OUT: SessionCheck = { data: null, isPending: false, error: null };
const SESSION_ENDED: SessionCheck = { data: null, isPending: false, error: { status: 401 } };
const CHECKING: SessionCheck = { data: null, isPending: true, error: null };
const UNREACHABLE: SessionCheck = { data: null, isPending: false, error: {} };
const UNREACHABLE_AFTER_SESSION: SessionCheck = { data: { user: {} }, isPending: false, error: {} };

const routes = {
  _layout: RootLayout,
  index: () => <Text>Home screen</Text>,
  'sign-in': () => <Text>Sign-in screen</Text>,
  'create-account': () => <Text>Create account screen</Text>,
};

beforeEach(() => {
  jest.resetAllMocks();
});

async function openApp(sessionCheck: SessionCheck, hasMark: boolean): Promise<void> {
  jest.mocked(authenticationClient.useSession).mockReturnValue(sessionCheck as never);
  jest.mocked(hasSignedInMark).mockReturnValue(hasMark);
  await renderRouter(routes, { initialUrl: '/' });
}

describe('with a session', () => {
  it('shows the home screen', async () => {
    await openApp(SIGNED_IN, false);
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });

  it('saves the signed-in mark', async () => {
    await openApp(SIGNED_IN, false);
    expect(saveSignedInMark).toHaveBeenCalled();
  });

  it('shows home at the sign-in address', async () => {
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

  it('removes the signed-in mark', async () => {
    await openApp(SIGNED_OUT, true);
    expect(removeSignedInMark).toHaveBeenCalled();
  });
});

describe('when the server ended the session', () => {
  it('shows the sign-in screen', async () => {
    await openApp(SESSION_ENDED, true);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });

  it('removes the signed-in mark', async () => {
    await openApp(SESSION_ENDED, true);
    expect(removeSignedInMark).toHaveBeenCalled();
  });
});

describe('when the session check is running', () => {
  it('shows home with the signed-in mark', async () => {
    await openApp(CHECKING, true);
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });

  it('shows sign-in without the mark', async () => {
    await openApp(CHECKING, false);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });

  it('keeps the signed-in mark', async () => {
    await openApp(CHECKING, true);
    expect(removeSignedInMark).not.toHaveBeenCalled();
  });
});

describe('when the server cannot be reached', () => {
  it('shows home with the signed-in mark', async () => {
    await openApp(UNREACHABLE, true);
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });

  it('shows sign-in without the mark', async () => {
    await openApp(UNREACHABLE, false);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });

  it('keeps the signed-in mark', async () => {
    await openApp(UNREACHABLE, true);
    expect(removeSignedInMark).not.toHaveBeenCalled();
  });
});

describe('when a check fails after an earlier session', () => {
  it('shows home with the signed-in mark', async () => {
    await openApp(UNREACHABLE_AFTER_SESSION, true);
    const homeScreen = screen.getByText('Home screen');
    expect(homeScreen).toBeOnTheScreen();
  });

  it('shows sign-in without the mark', async () => {
    await openApp(UNREACHABLE_AFTER_SESSION, false);
    const signInScreen = screen.getByText('Sign-in screen');
    expect(signInScreen).toBeOnTheScreen();
  });
});
