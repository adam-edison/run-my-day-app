import { sql } from 'drizzle-orm';

import type {
  Database,
  RepositoryDatabaseClientInterface,
} from '../../src/database/database.domain';

interface MigratedBlocksCalendar extends Record<string, unknown> {
  calendarId: string;
  name: string;
  isRead: boolean;
  eventTitles: string[];
}

export class MigratedBlocksCalendarRepository {
  private readonly database: Database;

  constructor({ databaseClient }: { databaseClient: RepositoryDatabaseClientInterface }) {
    this.database = databaseClient.database;
  }

  async insertConnectionWithChoice(userId: string, calendarId: string): Promise<void> {
    await this.database.execute(
      sql`insert into "google_calendar_connection"
          ("user_id", "encrypted_refresh_token", "blocks_calendar_id", "blocks_calendar_name", "last_read_at")
        values (${userId}, 'v1.iv.tag.ciphertext', ${calendarId}, ${calendarId}, now())`
    );
  }

  async insertConnectionWithoutChoice(userId: string): Promise<void> {
    await this.database.execute(
      sql`insert into "google_calendar_connection" ("user_id", "encrypted_refresh_token")
        values (${userId}, 'v1.iv.tag.ciphertext')`
    );
  }

  async insertEvent(userId: string, title: string): Promise<void> {
    await this.database.execute(
      sql`insert into "calendar_event" ("user_id", "google_event_id", "title", "kind", "start_date", "end_date")
        values (${userId}, ${title}, ${title}, 'allDay', '2026-12-19', '2026-12-20')`
    );
  }

  async findBlocksCalendars(userId: string): Promise<MigratedBlocksCalendar[]> {
    const result = await this.database.execute<MigratedBlocksCalendar>(
      sql`select "calendar"."calendar_id" as "calendarId", "calendar"."name",
          "calendar"."last_read_at" is not null as "isRead",
          array(
            select "title" from "calendar_event"
            where "calendar_event"."user_id" = "calendar"."user_id"
              and "calendar_event"."calendar_id" = "calendar"."calendar_id"
            order by "title"
          ) as "eventTitles"
        from "blocks_calendar" as "calendar"
        where "calendar"."user_id" = ${userId}`
    );
    return result.rows;
  }
}
