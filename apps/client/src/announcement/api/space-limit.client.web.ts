import { defaultSpaceLimit, toSavedSpaceLimit } from '@run-my-day/core/speech-preparation';

import type { SpaceLimitClientInterface } from '../announcement.domain';

const SPACE_LIMIT_KEY = 'run-my-day-announcement-space-limit';

export class SpaceLimitClient implements SpaceLimitClientInterface {
  read(): number {
    try {
      const savedLimit = localStorage.getItem(SPACE_LIMIT_KEY);
      return toSavedSpaceLimit(savedLimit);
    } catch {
      return defaultSpaceLimit;
    }
  }

  save(megabytes: number): void {
    try {
      const savedLimit = String(megabytes);
      localStorage.setItem(SPACE_LIMIT_KEY, savedLimit);
    } catch {
      return;
    }
  }

  async readAllowedBytes(): Promise<number | null> {
    try {
      const { quota } = await navigator.storage.estimate();
      return quota ?? null;
    } catch {
      return null;
    }
  }
}
