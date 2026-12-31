import { defaultSpaceLimit } from '@run-my-day/core/speech-preparation';

import type { SpaceLimitClientInterface } from '../../../src/announcement/announcement.domain';

export class SpaceLimitFake implements SpaceLimitClientInterface {
  savedLimit: number;
  private readonly allowedBytes: number | null;

  constructor(savedLimit = defaultSpaceLimit, allowedBytes: number | null = 10_737_418_240) {
    this.savedLimit = savedLimit;
    this.allowedBytes = allowedBytes;
  }

  read(): number {
    return this.savedLimit;
  }

  save(megabytes: number): void {
    this.savedLimit = megabytes;
  }

  async readAllowedBytes(): Promise<number | null> {
    return this.allowedBytes;
  }
}
