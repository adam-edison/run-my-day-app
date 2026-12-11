import type {
  AuthenticationOutcome,
  SignInCredentials,
} from '../authentication/authentication.domain';
import type { SignInEvent, SignInState, SignInStep } from './sign-in.domain';

export function nextSignInStep(state: SignInState, event: SignInEvent): SignInStep {
  if (event.type === 'left') {
    return { state: { type: 'left' }, effect: { type: 'none' } };
  }

  if (state.type === 'editing' && event.type === 'submitted') {
    return toSubmittedStep(event.credentials);
  }

  if (state.type === 'signingIn' && event.type === 'answered') {
    return toAnsweredStep(event.outcome);
  }

  if (state.type === 'signingIn' && event.type === 'failedUnexpectedly') {
    return { state: { type: 'crashed', error: event.error }, effect: { type: 'none' } };
  }

  return { state, effect: { type: 'none' } };
}

function toSubmittedStep(credentials: SignInCredentials): SignInStep {
  const labels = findEmptyLabels(credentials);

  if (labels.length > 0) {
    const failure = { type: 'emptyFields' as const, labels };
    return { state: { type: 'editing', failure }, effect: { type: 'none' } };
  }

  return { state: { type: 'signingIn' }, effect: { type: 'sendSignIn', credentials } };
}

function toAnsweredStep(outcome: AuthenticationOutcome): SignInStep {
  if (outcome.type === 'succeeded') {
    return { state: { type: 'signedIn' }, effect: { type: 'finishSignIn' } };
  }

  return { state: { type: 'editing', failure: outcome }, effect: { type: 'none' } };
}

function findEmptyLabels({ email, password }: SignInCredentials): string[] {
  const fields = Object.entries({ Email: email, Password: password });
  const emptyFields = fields.filter(([, value]) => value === '');

  return emptyFields.map(([label]) => label);
}
