import type { RememberedSignInInterface } from '../../../src/authentication/authentication.domain';

export class RememberedSignInFake implements RememberedSignInInterface {
  saveCount = 0;
  removeCount = 0;
  private state: 'saved' | 'expired' | 'none';

  constructor(saved = false) {
    this.state = saved ? 'saved' : 'none';
  }

  isSaved(): boolean {
    return this.state === 'saved';
  }

  hasSignedIn(): boolean {
    return this.state !== 'none';
  }

  save(): void {
    this.state = 'saved';
    this.saveCount += 1;
  }

  expire(): void {
    this.state = 'expired';
  }

  remove(): void {
    this.state = 'none';
    this.removeCount += 1;
  }
}
