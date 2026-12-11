import type { AuthenticationOutcome } from '../authentication/authentication';

export interface SignOutEffects {
  afterSignOut(): void;
}

export type SignOutFailure = Exclude<AuthenticationOutcome, { kind: 'succeeded' }>;

interface SignOutContents {
  failure: SignOutFailure | null;
  unexpectedError: { error: unknown } | null;
}

type SignOutEvent = { type: 'submitted' };

export interface SignOutMachineTypes {
  context: SignOutContents;
  events: SignOutEvent;
}

export const initialSignOutContents: SignOutContents = {
  failure: null,
  unexpectedError: null,
};
