import { vi } from 'vitest';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
} from '../../src/authentication/authentication';

export function createAuthenticationFixture() {
  const authentication = {
    signIn: vi.fn<AuthenticationInterface['signIn']>(),
    signUp: vi.fn<AuthenticationInterface['signUp']>(),
    signOut: vi.fn<AuthenticationInterface['signOut']>(),
  };
  const effects = { afterSignIn: vi.fn(), afterSignOut: vi.fn() };

  return { authentication, effects };
}

export function holdAuthenticationAnswer() {
  let answer!: (outcome: AuthenticationOutcome) => void;
  const promise = new Promise<AuthenticationOutcome>(resolve => {
    answer = resolve;
  });

  return { promise, answer };
}
