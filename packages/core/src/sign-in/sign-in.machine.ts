import type {
  AuthenticationOutcome,
  SignInCredentials,
} from '../authentication/authentication.domain';
import type { SignInEvent, SignInState, SignInStep } from './sign-in.domain';

export function nextSignInStep(state: SignInState, event: SignInEvent): SignInStep {
  if (event.type === 'left') {
    return { state: { name: 'left' }, effect: { kind: 'none' } };
  }

  if (state.name === 'editing' && event.type === 'submitted') {
    return toSubmittedStep(event.credentials);
  }

  if (state.name === 'signingIn' && event.type === 'answered') {
    return toAnsweredStep(event.outcome);
  }

  if (state.name === 'signingIn' && event.type === 'failedUnexpectedly') {
    return { state: { name: 'crashed', error: event.error }, effect: { kind: 'none' } };
  }

  return { state, effect: { kind: 'none' } };
}

function toSubmittedStep(credentials: SignInCredentials): SignInStep {
  const labels = findEmptyLabels(credentials);

  if (labels.length > 0) {
    const failure = { kind: 'emptyFields' as const, labels };
    return { state: { name: 'editing', failure }, effect: { kind: 'none' } };
  }

  return { state: { name: 'signingIn' }, effect: { kind: 'sendSignIn', credentials } };
}

function toAnsweredStep(outcome: AuthenticationOutcome): SignInStep {
  if (outcome.kind === 'succeeded') {
    return { state: { name: 'signedIn' }, effect: { kind: 'finishSignIn' } };
  }

  return { state: { name: 'editing', failure: outcome }, effect: { kind: 'none' } };
}

function findEmptyLabels({ email, password }: SignInCredentials): string[] {
  const fields = Object.entries({ Email: email, Password: password });
  const emptyFields = fields.filter(([, value]) => value === '');

  return emptyFields.map(([label]) => label);
}
