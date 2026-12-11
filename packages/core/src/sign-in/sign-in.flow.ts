import type {
  AuthenticationInterface,
  SignInCredentials,
  SignInEffects,
} from '../authentication/authentication.domain';
import {
  initialSignInState,
  type SignInEffect,
  type SignInEvent,
  type SignInState,
} from './sign-in.domain';
import { nextSignInStep } from './sign-in.machine';

export class SignInFlow {
  private state = initialSignInState;
  private controller = new AbortController();
  private readonly listeners = new Set<() => void>();
  private readonly authentication: AuthenticationInterface;
  private readonly effects: SignInEffects;

  constructor(authentication: AuthenticationInterface, effects: SignInEffects) {
    this.authentication = authentication;
    this.effects = effects;
  }

  readonly getState = (): SignInState => this.state;
  readonly subscribe = (listener: () => void): (() => void) => this.addListener(listener);

  open(): void {
    this.controller = new AbortController();
    this.state = initialSignInState;
    this.notify();
  }

  close(): void {
    this.send({ type: 'left' });
    this.controller.abort();
  }

  submit(credentials: SignInCredentials): void {
    this.send({ type: 'submitted', credentials });
  }

  private send(event: SignInEvent): void {
    const step = nextSignInStep(this.state, event);
    this.state = step.state;

    this.notify();
    this.perform(step.effect);
  }

  private perform(effect: SignInEffect): void {
    if (effect.kind === 'sendSignIn') {
      void this.sendSignIn(effect.credentials);
      return;
    }

    if (effect.kind === 'finishSignIn') {
      this.effects.afterSignIn();
    }
  }

  private async sendSignIn(credentials: SignInCredentials): Promise<void> {
    const event = await this.attemptSignIn(credentials);

    this.send(event);
  }

  private async attemptSignIn(credentials: SignInCredentials): Promise<SignInEvent> {
    try {
      const outcome = await this.authentication.signIn(credentials, this.controller.signal);
      return { type: 'answered', outcome };
    } catch (error) {
      return { type: 'failedUnexpectedly', error };
    }
  }

  private addListener(listener: () => void): () => void {
    this.listeners.add(listener);

    return this.removeListener.bind(this, listener);
  }

  private removeListener(listener: () => void): void {
    this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}
