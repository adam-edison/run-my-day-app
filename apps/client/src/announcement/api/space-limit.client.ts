import { defaultSpaceLimit } from '@run-my-day/core/speech-preparation';

import type { SpaceLimitClientInterface } from '../announcement.domain';

export class SpaceLimitClient implements SpaceLimitClientInterface {
  read(): number {
    return defaultSpaceLimit;
  }

  save(): void {}

  async readAllowedBytes(): Promise<number | null> {
    return null;
  }
}
