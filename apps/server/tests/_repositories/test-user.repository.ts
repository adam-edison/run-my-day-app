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

  async createUser(newUser: NewUser): Promise<string> {
    const [createdUser] = await this.database
      .insert(user)
      .values(newUser)
      .returning({ id: user.id });

    if (createdUser === undefined)
      throw new Error('PostgreSQL returned no user after inserting it');

    return createdUser.id;
  }

  async deleteUser(userId: string): Promise<void> {
    const hasUserId = eq(user.id, userId);
    await this.database.delete(user).where(hasUserId);
  }
}
