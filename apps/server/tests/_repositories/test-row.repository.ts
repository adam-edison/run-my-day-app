import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';

import type { DatabaseClientInterface } from '../../src/database/database.domain';
import type {
  NewOwner,
  QueryUser,
  QueryUserNewOwner,
  QueryUserRowOwner,
  QueryUserRowOwnerLabel,
  RowLabel,
  RowOwner,
} from './test-row.domain';
import { testRow } from './test-row.schema';

export class TestRowRepository {
  private readonly databaseClient: DatabaseClientInterface;

  constructor({ databaseClient }: { databaseClient: DatabaseClientInterface }) {
    this.databaseClient = databaseClient;
  }

  async createRowAsUser({ queryUserId, rowOwnerId, label }: QueryUserRowOwnerLabel): Promise<void> {
    const values = { id: randomUUID(), userId: rowOwnerId, label };
    await this.databaseClient.runAsUser({
      userId: queryUserId,
      run: transaction => transaction.insert(testRow).values(values),
    });
  }

  findLabelsAsUser({ queryUserId }: QueryUser): Promise<RowLabel[]> {
    return this.databaseClient.runAsUser({
      userId: queryUserId,
      run: transaction => transaction.select({ label: testRow.label }).from(testRow),
    });
  }

  async updateLabelsAsUser({
    queryUserId,
    rowOwnerId,
    label,
  }: QueryUserRowOwnerLabel): Promise<void> {
    const ofRowOwner = eq(testRow.userId, rowOwnerId);
    await this.databaseClient.runAsUser({
      userId: queryUserId,
      run: transaction => transaction.update(testRow).set({ label }).where(ofRowOwner),
    });
  }

  async deleteRowsAsUser({ queryUserId, rowOwnerId }: QueryUserRowOwner): Promise<void> {
    const ofRowOwner = eq(testRow.userId, rowOwnerId);
    await this.databaseClient.runAsUser({
      userId: queryUserId,
      run: transaction => transaction.delete(testRow).where(ofRowOwner),
    });
  }

  async updateOwnersAsUser({ queryUserId, newOwnerId }: QueryUserNewOwner): Promise<void> {
    await this.databaseClient.runAsUser({
      userId: queryUserId,
      run: transaction => transaction.update(testRow).set({ userId: newOwnerId }),
    });
  }

  findRowOwnerLabels({ rowOwnerId }: RowOwner): Promise<RowLabel[]> {
    const ofRowOwner = eq(testRow.userId, rowOwnerId);
    return this.databaseClient.database
      .select({ label: testRow.label })
      .from(testRow)
      .where(ofRowOwner);
  }

  findLabelsWithoutUser(): Promise<RowLabel[]> {
    return this.databaseClient.database.select({ label: testRow.label }).from(testRow);
  }

  async updateOwnersWithoutUser({ newOwnerId }: NewOwner): Promise<void> {
    await this.databaseClient.database.update(testRow).set({ userId: newOwnerId });
  }
}
