import type { ReadyFileClientInterface } from '../../../src/database-maintenance/database-maintenance.domain';
import { createUnendingPromise } from '../unending-promise.fake';

export const READY_FILE_FAILURE = new Error('The ready file folder is missing');

export class ReadyFileClientFake implements ReadyFileClientInterface {
  writeCount = 0;

  async writeReadyFile(): Promise<void> {
    this.writeCount += 1;
  }
}

export class FailedReadyFileClientFake implements ReadyFileClientInterface {
  writeCount = 0;

  async writeReadyFile(): Promise<void> {
    throw READY_FILE_FAILURE;
  }
}

export class UnendingReadyFileClientFake implements ReadyFileClientInterface {
  writeCount = 0;

  async writeReadyFile(): Promise<void> {
    await createUnendingPromise();
  }
}
