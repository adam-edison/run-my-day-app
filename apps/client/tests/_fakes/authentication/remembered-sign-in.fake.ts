import type { RememberedSignInInterface } from '../../../src/authentication/authentication.domain';

export class RememberedSignInFake implements RememberedSignInInterface {
  saveCount = 0;
  removeCount = 0;
  private saved: boolean;

  constructor(saved = false) {
    this.saved = saved;
  }

  isSaved(): boolean {
    return this.saved;
  }

  save(): void {
    this.saved = true;
    this.saveCount += 1;
  }

  remove(): void {
    this.saved = false;
    this.removeCount += 1;
  }
}
