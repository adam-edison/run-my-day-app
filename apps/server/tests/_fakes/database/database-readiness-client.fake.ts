import assert from 'node:assert';

import type { DatabaseReadinessClientInterface } from '../../../src/database/database.domain';

export const UNREACHABLE_DATABASE = new Error('The database does not accept connections');

export class DatabaseReadinessClientFake implements DatabaseReadinessClientInterface {
  checkCount = 0;
  private readonly checks: Array<() => void>;

  constructor(failedCheckCount = 0) {
    const failedChecks = Array.from({ length: failedCheckCount }, () => throwUnreachable);
    this.checks = [...failedChecks, runPassingCheck];
  }

  checkAcceptingConnections(): void {
    const check = this.checks[this.checkCount];
    assert(check !== undefined);
    this.checkCount += 1;
    check();
  }
}

export class UnreachableDatabaseReadinessClientFake implements DatabaseReadinessClientInterface {
  checkCount = 0;

  checkAcceptingConnections(): void {
    this.checkCount += 1;
    throwUnreachable();
  }
}

function runPassingCheck(): void {}

function throwUnreachable(): never {
  throw UNREACHABLE_DATABASE;
}
