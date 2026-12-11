import assert from 'node:assert';

import type { DatabaseReadinessClientInterface } from '../../../src/database/database.domain';

export class DatabaseReadinessClientFake implements DatabaseReadinessClientInterface {
  checkCount = 0;
  private readonly failedCheckCount: number;

  constructor(failedCheckCount = 0) {
    this.failedCheckCount = failedCheckCount;
  }

  checkAcceptingConnections(): void {
    assert(this.checkCount <= this.failedCheckCount);
    this.checkCount += 1;
    if (this.checkCount <= this.failedCheckCount) {
      throwUnreachable();
    }
  }
}

export class UnreachableDatabaseReadinessClientFake implements DatabaseReadinessClientInterface {
  checkCount = 0;

  checkAcceptingConnections(): void {
    this.checkCount += 1;
    throwUnreachable();
  }
}

function throwUnreachable(): never {
  throw new Error('The database does not accept connections');
}
