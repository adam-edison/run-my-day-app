import type { AuthenticationOutcome } from '../authentication/authentication';

export interface SignOutEffects {
  afterSignOut(): void;
}

export type SignOutFailure = Exclude<AuthenticationOutcome, { type: 'succeeded' }>;

interface SignOutContents {
  failure: SignOutFailure | null;
  unexpectedError: { error: unknown } | null;
}

export type SignOutEvent =
  | { type: 'submitted' }
  | { type: 'accepted' }
  | { type: 'refused'; rejection: SignOutFailure }
  | { type: 'crashed'; error: unknown };

export interface SignOutMachineTypes {
  context: SignOutContents;
  events: SignOutEvent;
}

export interface SignOutPieceInput {
  context: SignOutContents;
  event: SignOutEvent;
}

export const initialSignOutContents: SignOutContents = {
  failure: null,
  unexpectedError: null,
};
