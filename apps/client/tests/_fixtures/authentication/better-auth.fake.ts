import { vi } from 'vitest';

import type {
  BetterAuthInterface,
  BetterAuthSessionSnapshot,
} from '../../../src/authentication/authentication.domain';

export function createBetterAuthFake(
  value: BetterAuthSessionSnapshot | undefined
): BetterAuthInterface {
  return {
    client: {
      signIn: { email: vi.fn() },
      signUp: { email: vi.fn() },
      signOut: vi.fn(),
      useSession: { value, listen: vi.fn() },
    },
  };
}
