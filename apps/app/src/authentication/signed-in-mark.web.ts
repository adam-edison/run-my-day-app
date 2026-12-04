const SIGNED_IN_MARK_KEY = 'run-my-day-signed-in';

export function hasSignedInMark(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_MARK_KEY) !== null;
  } catch {
    return false;
  }
}

export function saveSignedInMark(): void {
  runStorageChange(() => localStorage.setItem(SIGNED_IN_MARK_KEY, 'true'));
}

export function removeSignedInMark(): void {
  runStorageChange(() => localStorage.removeItem(SIGNED_IN_MARK_KEY));
}

function runStorageChange(change: () => void): void {
  try {
    change();
  } catch {
    ignoreStorageFailure();
  }
}

function ignoreStorageFailure(): void {}
