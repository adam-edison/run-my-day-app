import { eq } from 'drizzle-orm';

import { user } from '../../src/database/authentication.schema';
import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';
import type { NewUser } from './test-user.domain';

export class TestUserRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async createUser({ userId, name, email }: NewUser): Promise<void> {
    await this.database.insert(user).values({ id: userId, name, email });
  }

  async deleteUser(userId: string): Promise<void> {
    const hasUserId = eq(user.id, userId);
    await this.database.delete(user).where(hasUserId);
  }
}
