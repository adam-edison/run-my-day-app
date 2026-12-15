import type { RememberedSignInInterface } from '../authentication.domain';

const REMEMBERED_SIGN_IN_KEY = 'run-my-day-signed-in';
const SIGNED_IN = 'true';
const EXPIRED = 'expired';

export class RememberedSignInClient implements RememberedSignInInterface {
  isSaved(): boolean {
    return this.readSaved() === SIGNED_IN;
  }

  hasSignedIn(): boolean {
    return this.readSaved() !== null;
  }

  save(): void {
    this.runStorageChange(() => localStorage.setItem(REMEMBERED_SIGN_IN_KEY, SIGNED_IN));
  }

  expire(): void {
    this.runStorageChange(() => localStorage.setItem(REMEMBERED_SIGN_IN_KEY, EXPIRED));
  }

  remove(): void {
    this.runStorageChange(() => localStorage.removeItem(REMEMBERED_SIGN_IN_KEY));
  }

  private readSaved(): string | null {
    try {
      return localStorage.getItem(REMEMBERED_SIGN_IN_KEY);
    } catch {
      return null;
    }
  }

  private runStorageChange(change: () => void): void {
    try {
      change();
    } catch {
      return;
    }
  }
}
