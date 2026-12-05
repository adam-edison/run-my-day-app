import { render, screen, userEvent } from '@testing-library/react-native';

import { authenticationClient } from '../../src/authentication/authentication-client';
import { AuthenticationSendingProvider } from '../../src/authentication/AuthenticationSendingProvider';
import { reloadAtSignIn } from '../../src/authentication/reload-at-sign-in';
import * as rememberedSignIn from '../../src/authentication/remembered-sign-in';
import { SignOutButton } from '../../src/authentication/SignOutButton';

jest.mock('../../src/authentication/authentication-client', () => ({
  authenticationClient: { signOut: jest.fn() },
}));
jest.mock('../../src/authentication/remembered-sign-in', () => ({ remove: jest.fn() }));
jest.mock('../../src/authentication/reload-at-sign-in', () => ({ reloadAtSignIn: jest.fn() }));

const signOut = jest.mocked(authenticationClient.signOut);

beforeEach(() => {
  jest.resetAllMocks();
});

async function tapSignOut(): Promise<void> {
  const user = userEvent.setup();
  await render(<SignOutButton />, { wrapper: AuthenticationSendingProvider });
  const signOutButton = screen.getByRole('button', { name: 'Sign out' });
  await user.press(signOutButton);
}

describe('when the server ends the session', () => {
  it('removes the remembered sign-in', async () => {
    signOut.mockResolvedValue({ data: { success: true }, error: null } as never);
    await tapSignOut();
    expect(rememberedSignIn.remove).toHaveBeenCalled();
  });

  it('reloads the app at the sign-in screen', async () => {
    signOut.mockResolvedValue({ data: { success: true }, error: null } as never);
    await tapSignOut();
    expect(reloadAtSignIn).toHaveBeenCalled();
  });
});

describe('when the server does not answer', () => {
  it('shows that the server is unreachable', async () => {
    signOut.mockRejectedValue(new TypeError('Failed to fetch'));
    await tapSignOut();
    const message = await screen.findByText('The server cannot be reached');
    expect(message).toBeOnTheScreen();
  });

  it('keeps the remembered sign-in', async () => {
    signOut.mockRejectedValue(new TypeError('Failed to fetch'));
    await tapSignOut();
    await screen.findByText('The server cannot be reached');
    expect(rememberedSignIn.remove).not.toHaveBeenCalled();
  });

  it('does not reload the app', async () => {
    signOut.mockRejectedValue(new TypeError('Failed to fetch'));
    await tapSignOut();
    await screen.findByText('The server cannot be reached');
    expect(reloadAtSignIn).not.toHaveBeenCalled();
  });
});
