import { asValue } from 'awilix';
import { sql } from 'drizzle-orm';

import type { DatabaseClientInterface } from '../database/database.domain';

import type {
  CalendarReadRunnerInput,
  CalendarReadRunnerInterface,
  CalendarReadServices,
} from './calendar-check.domain';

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

  async isReadUser(userId: string): Promise<boolean> {
    const result = await this.databaseClient.database.execute(
      sql`select user_id from list_calendar_read_user_ids() where user_id = ${userId}`
    );
    return result.rows.length > 0;
  }

  readCalendarForUser(userId: string): Promise<void> {
    return this.runForUser(userId, services => services.calendarEventsReadService.readEvents());
  }

  keepWatchForUser(userId: string): Promise<void> {
    return this.runForUser(userId, services => services.calendarWatchService.keepWatch());
  }

  private async runForUser(
    userId: string,
    run: (services: CalendarReadServices) => Promise<unknown>
  ): Promise<void> {
    const scope = this.appContainer.createScope();
    try {
      await this.databaseClient.runAsUser({
        userId,
        run: async databaseTransaction => {
          scope.register({
            databaseTransaction: asValue(databaseTransaction),
            signedInUser: asValue({ id: userId }),
          });
          await run(scope.cradle);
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
