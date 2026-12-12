import { randomUUID } from 'node:crypto';

import type { IdClientInterface } from './id.domain';

export class IdClient implements IdClientInterface {
  newId(): string {
    return randomUUID();
  }
}
