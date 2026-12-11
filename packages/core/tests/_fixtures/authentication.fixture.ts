import { onTestFinished, vi } from 'vitest';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
  SignInCredentials,
} from '../../src/authentication/authentication';
import { createCreateAccountStore } from '../../src/create-account/create-account';
import { createSignInStore } from '../../src/sign-in/sign-in';
import { createSignOutStore } from '../../src/sign-out/sign-out';

export function createSignInFixture() {
  return createAuthenticationFixture(createSignInStore);
}

export function createAccountFixture() {
  return createAuthenticationFixture(createCreateAccountStore);
}

export function createSignOutFixture() {
  return createAuthenticationFixture(createSignOutStore);
}

export function enterCredentials(
  store: ReturnType<typeof createSignInFixture>['store'],
  credentials: SignInCredentials
): void {
  store.send({ type: 'fieldChanged', field: 'email', value: credentials.email });
  store.send({ type: 'fieldChanged', field: 'password', value: credentials.password });
}

export function enterAccount(
  store: ReturnType<typeof createAccountFixture>['store'],
  account: NewAccount
): void {
  store.send({ type: 'fieldChanged', field: 'name', value: account.name });
  store.send({ type: 'fieldChanged', field: 'email', value: account.email });
  store.send({ type: 'fieldChanged', field: 'password', value: account.password });
}

export function holdAuthenticationAnswer() {
  let answer!: (outcome: AuthenticationOutcome) => void;
  const promise = new Promise<AuthenticationOutcome>(resolve => {
    answer = resolve;
  });

  return { promise, answer };
}

function createAuthenticationFixture<Store extends { subscribe(listener: () => void): () => void }>(
  createStore: (
    authentication: AuthenticationInterface,
    effects: { afterSignIn(): void; afterSignOut(): void }
  ) => Store
) {
  const authentication = {
    signIn: vi.fn<AuthenticationInterface['signIn']>(),
    signUp: vi.fn<AuthenticationInterface['signUp']>(),
    signOut: vi.fn<AuthenticationInterface['signOut']>(),
  };
  const effects = { afterSignIn: vi.fn(), afterSignOut: vi.fn() };
  const store = createStore(authentication, effects);
  const unsubscribe = store.subscribe(vi.fn());
  onTestFinished(unsubscribe);

  return { authentication, effects, store, unsubscribe };
}
