import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  BlocksCalendarChoice,
  CalendarConnection,
  CalendarConnectionRepositoryInput,
  CalendarConnectionRepositoryInterface,
  StoredCalendarConnection,
  StoredConnectionRow,
} from './calendar.domain';
import { googleCalendarConnection } from './calendar-connection.schema';

const connectionColumns = {
  userId: googleCalendarConnection.userId,
  encryptedRefreshToken: googleCalendarConnection.encryptedRefreshToken,
};

const storedConnectionColumns = {
  ...connectionColumns,
  blocksCalendarId: googleCalendarConnection.blocksCalendarId,
  blocksCalendarName: googleCalendarConnection.blocksCalendarName,
  lastReadAt: googleCalendarConnection.lastReadAt,
};

export class CalendarConnectionRepository implements CalendarConnectionRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: CalendarConnectionRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async findConnections(userId: string): Promise<StoredCalendarConnection[]> {
    const ownedByUser = eq(googleCalendarConnection.userId, userId);
    const rows = await this.transaction
      .select(storedConnectionColumns)
      .from(googleCalendarConnection)
      .where(ownedByUser);
    return rows.map(toStoredConnection);
  }

  async lockConnections(userId: string): Promise<StoredCalendarConnection[]> {
    const ownedByUser = eq(googleCalendarConnection.userId, userId);
    const rows = await this.transaction
      .select(storedConnectionColumns)
      .from(googleCalendarConnection)
      .where(ownedByUser)
      .for('update');
    return rows.map(toStoredConnection);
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

  async saveBlocksCalendar({ userId, blocksCalendar }: BlocksCalendarChoice): Promise<void> {
    const ownedByUser = eq(googleCalendarConnection.userId, userId);
    await this.transaction
      .update(googleCalendarConnection)
      .set({ blocksCalendarId: blocksCalendar.id, blocksCalendarName: blocksCalendar.name })
      .where(ownedByUser);
  }

  async saveLastReadAt(userId: string, lastReadAt: Date | null): Promise<void> {
    const ownedByUser = eq(googleCalendarConnection.userId, userId);
    await this.transaction.update(googleCalendarConnection).set({ lastReadAt }).where(ownedByUser);
  }

  deleteConnections(userId: string): Promise<CalendarConnection[]> {
    const ownedByUser = eq(googleCalendarConnection.userId, userId);
    return this.transaction
      .delete(googleCalendarConnection)
      .where(ownedByUser)
      .returning(connectionColumns);
  }
}

function toStoredConnection({
  blocksCalendarId,
  blocksCalendarName,
  ...connection
}: StoredConnectionRow): StoredCalendarConnection {
  const blocksCalendar =
    blocksCalendarId === null ? null : { id: blocksCalendarId, name: blocksCalendarName ?? '' };
  return { ...connection, blocksCalendar };
}
