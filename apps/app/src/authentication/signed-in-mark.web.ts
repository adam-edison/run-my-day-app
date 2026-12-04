const SIGNED_IN_MARK_KEY = 'run-my-day-signed-in';

export function hasSignedInMark(): boolean {
  return localStorage.getItem(SIGNED_IN_MARK_KEY) !== null;
}

export function saveSignedInMark(): void {
  localStorage.setItem(SIGNED_IN_MARK_KEY, 'true');
}

export function removeSignedInMark(): void {
  localStorage.removeItem(SIGNED_IN_MARK_KEY);
}
