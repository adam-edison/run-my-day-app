import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  CalendarConnection,
  CalendarConnectionRepositoryInput,
  CalendarConnectionRepositoryInterface,
} from './calendar.domain';
import { googleCalendarConnection } from './calendar-connection.schema';

const connectionColumns = {
  userId: googleCalendarConnection.userId,
  encryptedRefreshToken: googleCalendarConnection.encryptedRefreshToken,
};

export class CalendarConnectionRepository implements CalendarConnectionRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: CalendarConnectionRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async findConnections(userId: string): Promise<CalendarConnection[]> {
    const ownedByUser = eq(googleCalendarConnection.userId, userId);
    return this.transaction
      .select(connectionColumns)
      .from(googleCalendarConnection)
      .where(ownedByUser);
  }

  async lockConnections(userId: string): Promise<CalendarConnection[]> {
    const ownedByUser = eq(googleCalendarConnection.userId, userId);
    return this.transaction
      .select(connectionColumns)
      .from(googleCalendarConnection)
      .where(ownedByUser)
      .for('update');
  }

  async saveConnection(connection: CalendarConnection): Promise<void> {
    await this.transaction
      .insert(googleCalendarConnection)
      .values(connection)
      .onConflictDoUpdate({
        target: googleCalendarConnection.userId,
        set: { encryptedRefreshToken: connection.encryptedRefreshToken },
      });
  }

  deleteConnections(userId: string): Promise<CalendarConnection[]> {
    const ownedByUser = eq(googleCalendarConnection.userId, userId);
    return this.transaction
      .delete(googleCalendarConnection)
      .where(ownedByUser)
      .returning(connectionColumns);
  }
}
