import type { KeptInputInterface } from '../authentication.domain';

const KEPT_INPUT_PREFIX = 'run-my-day-kept-input ';

export class KeptInputClient implements KeptInputInterface {
  keep(key: string, value: unknown): void {
    const storageKey = toStorageKey(key);
    const stored = JSON.stringify(value);
    this.runStorageChange(() => sessionStorage.setItem(storageKey, stored));
  }

  read(key: string): unknown {
    const storageKey = toStorageKey(key);

    try {
      const stored = sessionStorage.getItem(storageKey);
      return stored === null ? undefined : (JSON.parse(stored, toKnownStatus) as unknown);
    } catch {
      return undefined;
    }
  }

  remove(key: string): void {
    const storageKey = toStorageKey(key);
    this.runStorageChange(() => sessionStorage.removeItem(storageKey));
  }

  clear(): void {
    this.runStorageChange(() => {
      const keptKeys = Object.keys(sessionStorage).filter(key => key.startsWith(KEPT_INPUT_PREFIX));
      for (const key of keptKeys) {
        sessionStorage.removeItem(key);
      }
    });
  }

  private runStorageChange(change: () => void): void {
    try {
      change();
    } catch {
      return;
    }
  }
}

function toKnownStatus(name: string, value: unknown): unknown {
  return name === 'status' && value === 'inbox' ? 'ready' : value;
}

function toStorageKey(key: string): string {
  return `${KEPT_INPUT_PREFIX}${key}`;
}
