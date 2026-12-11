import type { RememberedSignInInterface } from '../authentication.domain';

export class RememberedSignInClient implements RememberedSignInInterface {
  isSaved(): boolean {
    return false;
  }

  save(): void {}

  remove(): void {}
}
