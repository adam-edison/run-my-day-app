import type { SignInReloadInterface } from '../authentication.domain';

export class SignInReloadClient implements SignInReloadInterface {
  reloadSignIn(): void {
    window.location.replace('/sign-in');
  }
}
