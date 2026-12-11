import type { DatabaseHandle, OpenDatabaseInput } from '../../../src/database/database.domain';
import { DatabasePoolClient } from '../../../src/database/database-pool.client';

export class SingleConnectionDatabasePoolClientFake extends DatabasePoolClient {
  override openDatabase(input: OpenDatabaseInput): DatabaseHandle {
    return super.openDatabase({ ...input, maxConnections: 1 });
  }
}
