import type { SignInReloadInterface } from './authentication.domain';

export class SignInReloadClient implements SignInReloadInterface {
  reloadAtSignIn(): void {
    window.location.replace('/sign-in');
  }
}
