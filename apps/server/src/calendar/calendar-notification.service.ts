import type { LoggerClientInterface } from '../logging/logging.domain';
import type { CalendarReadRunnerInterface } from './calendar-check.domain';
import type {
  CalendarNotificationServiceInput,
  CalendarNotificationServiceInterface,
  ChannelIdentity,
} from './calendar-watch.domain';
import type { CalendarCryptoClientInterface } from './calendar.domain';
import { ChannelRefusedError } from './calendar.error';

export class CalendarNotificationService implements CalendarNotificationServiceInterface {
  private readonly cryptoClient: CalendarCryptoClientInterface;
  private readonly calendarReadRunner: CalendarReadRunnerInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor(input: CalendarNotificationServiceInput) {
    this.cryptoClient = input.calendarCryptoClient;
    this.calendarReadRunner = input.calendarReadRunner;
    this.loggerClient = input.loggerClient;
  }

  findUserIdOrThrow(channel: ChannelIdentity): string {
    try {
      return this.cryptoClient.openChannel(channel);
    } catch (error) {
      throw new ChannelRefusedError({ cause: error });
    }
  }

  async readChangedCalendar(userId: string): Promise<void> {
    try {
      if (await this.calendarReadRunner.isReadUser(userId)) {
        await this.calendarReadRunner.readCalendarForUser(userId);
      }
    } catch (error) {
      this.loggerClient.error(error, 'A calendar read after a Google notification failed');
    }
  }
}
