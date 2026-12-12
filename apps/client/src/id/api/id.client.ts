import { randomUUID } from 'expo-crypto';

import type { IdClientInterface } from '../id.domain';

export class IdClient implements IdClientInterface {
  createId(): string {
    return randomUUID();
  }
}
