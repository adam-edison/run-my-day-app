import type { RememberedSignInInterface } from '../authentication.domain';

export class RememberedSignInClient implements RememberedSignInInterface {
  isSaved(): boolean {
    return false;
  }

  hasSignedIn(): boolean {
    return false;
  }

  save(): void {}

  expire(): void {}

  remove(): void {}
}
