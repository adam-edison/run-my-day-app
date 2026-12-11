import type { RememberedSignInInterface } from '../authentication.domain';

const REMEMBERED_SIGN_IN_KEY = 'run-my-day-signed-in';

export class RememberedSignInClient implements RememberedSignInInterface {
  isSaved(): boolean {
    try {
      return localStorage.getItem(REMEMBERED_SIGN_IN_KEY) !== null;
    } catch {
      return false;
    }
  }

  save(): void {
    this.runStorageChange(() => localStorage.setItem(REMEMBERED_SIGN_IN_KEY, 'true'));
  }

  remove(): void {
    this.runStorageChange(() => localStorage.removeItem(REMEMBERED_SIGN_IN_KEY));
  }

  private runStorageChange(change: () => void): void {
    try {
      change();
    } catch {
      return;
    }
  }
}
