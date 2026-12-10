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
    runStorageChange(() => localStorage.setItem(REMEMBERED_SIGN_IN_KEY, 'true'));
  }

  remove(): void {
    runStorageChange(() => localStorage.removeItem(REMEMBERED_SIGN_IN_KEY));
  }
}

function runStorageChange(change: () => void): void {
  try {
    change();
  } catch {
    return;
  }
}
