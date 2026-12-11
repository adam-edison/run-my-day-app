import { vi } from 'vitest';

import { createAuthenticationStore } from '../../src/authentication/authentication';

export function createAuthenticationFixture() {
  const authentication = { signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn() };
  const effects = { afterSignIn: vi.fn(), afterSignOut: vi.fn() };
  const store = createAuthenticationStore(authentication, effects);
  return { authentication, effects, store };
}
