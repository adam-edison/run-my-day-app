import { toComparableInvitationCode } from '@run-my-day/core/authentication';
import { and, eq, sql } from 'drizzle-orm';

import { invitationCode } from '../database/authentication.schema';
import type { Database, RepositoryDatabaseClientInterface } from '../database/database.domain';
import type { InvitationCodeRepositoryInterface } from './authentication.domain';

export class InvitationCodeRepository implements InvitationCodeRepositoryInterface {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async findValidCodeIds(code: string): Promise<string[]> {
    const comparableCode = toComparableInvitationCode(code);
    const isSameCode = eq(sql`lower(${invitationCode.code})`, comparableCode);
    const isValid = eq(invitationCode.isValid, true);
    const isSameValidCode = and(isSameCode, isValid);
    const rows = await this.database
      .select({ id: invitationCode.id })
      .from(invitationCode)
      .where(isSameValidCode);

    return rows.map(({ id }) => id);
  }
}
