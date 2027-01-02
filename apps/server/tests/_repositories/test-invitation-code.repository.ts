import { eq } from 'drizzle-orm';

import { invitationCode, user } from '../../src/database/authentication.schema';
import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';

export class TestInvitationCodeRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async addCode(code: string): Promise<void> {
    await this.database.insert(invitationCode).values({ code });
  }

  async setValid(code: string, isValid: boolean): Promise<void> {
    await this.database
      .update(invitationCode)
      .set({ isValid })
      .where(eq(invitationCode.code, code));
  }

  async deleteCode(code: string): Promise<void> {
    await this.database.delete(invitationCode).where(eq(invitationCode.code, code));
  }

  async findCodes(code: string) {
    return this.database
      .select({ code: invitationCode.code, isValid: invitationCode.isValid })
      .from(invitationCode)
      .where(eq(invitationCode.code, code));
  }

  async findUsersWithCode(email: string) {
    return this.database
      .select({ name: user.name, code: invitationCode.code })
      .from(user)
      .leftJoin(invitationCode, eq(user.invitationCodeId, invitationCode.id))
      .where(eq(user.email, email));
  }
}
