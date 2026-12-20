import { asValue } from 'awilix';
import { sql } from 'drizzle-orm';

import type { DatabaseClientInterface } from '../database/database.domain';

import type { CalendarReadRunnerInput, CalendarReadRunnerInterface } from './calendar.domain';

export class CalendarReadRunnerClient implements CalendarReadRunnerInterface {
  private readonly appContainer: CalendarReadRunnerInput['appContainer'];
  private readonly databaseClient: DatabaseClientInterface;

  constructor({ appContainer, databaseClient }: CalendarReadRunnerInput) {
    this.appContainer = appContainer;
    this.databaseClient = databaseClient;
  }

  async listReadUserIds(): Promise<string[]> {
    const result = await this.databaseClient.database.execute<{ user_id: string }>(
      sql`select user_id from list_calendar_read_user_ids()`
    );
    return result.rows.map(toUserId);
  }

  async readCalendarForUser(userId: string): Promise<void> {
    const scope = this.appContainer.createScope();
    try {
      await this.databaseClient.runAsUser({
        userId,
        run: async databaseTransaction => {
          scope.register({
            databaseTransaction: asValue(databaseTransaction),
            signedInUser: asValue({ id: userId }),
          });
          await scope.cradle.calendarEventsReadService.readEvents();
        },
      });
    } finally {
      await scope.dispose();
    }
  }
}

function toUserId(row: { user_id: string }): string {
  return row.user_id;
}
