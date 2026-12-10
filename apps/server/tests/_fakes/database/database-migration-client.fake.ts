import type { DatabaseMigrationClientInterface } from '../../../src/database/database.domain';

export class DatabaseMigrationClientFake implements DatabaseMigrationClientInterface {
  migrationCount = 0;

  async migrate(): Promise<void> {
    this.migrationCount += 1;
  }
}

export class FailedDatabaseMigrationClientFake extends DatabaseMigrationClientFake {
  override async migrate(): Promise<void> {
    await super.migrate();
    throw new Error('The migration failed');
  }
}
