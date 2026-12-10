import { TestRowRepository } from '../../_repositories/test-row.repository';
import { createAppDatabaseClient, createOwnerDatabaseClient } from './test-database';

export function createAppTestRowRepository(): TestRowRepository {
  const databaseClient = createAppDatabaseClient();
  return new TestRowRepository({ databaseClient });
}

export function createOwnerTestRowRepository(): TestRowRepository {
  const databaseClient = createOwnerDatabaseClient();
  return new TestRowRepository({ databaseClient });
}
