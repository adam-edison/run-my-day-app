import type { SignInReloadInterface } from '../../../src/authentication/authentication.domain';

export class SignInReloadFake implements SignInReloadInterface {
  reloadCount = 0;

  reloadSignIn(): void {
    this.reloadCount += 1;
  }
}
