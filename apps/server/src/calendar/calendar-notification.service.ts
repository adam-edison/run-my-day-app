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
  private readonly runningReads = new Map<string, Promise<void>>();
  private readonly waitingReads = new Map<string, Promise<void>>();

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

  readChangedCalendar(userId: string): Promise<void> {
    const runningRead = this.runningReads.get(userId);

    if (runningRead === undefined) {
      return this.startRead(userId);
    }

    const waitingRead = this.waitingReads.get(userId) ?? this.readAfter(runningRead, userId);
    this.waitingReads.set(userId, waitingRead);
    return waitingRead;
  }

  private async readAfter(runningRead: Promise<void>, userId: string): Promise<void> {
    await runningRead;
    this.waitingReads.delete(userId);
    await this.startRead(userId);
  }

  private startRead(userId: string): Promise<void> {
    const read = this.read(userId).finally(() => this.runningReads.delete(userId));
    this.runningReads.set(userId, read);
    return read;
  }

  private async read(userId: string): Promise<void> {
    try {
      if (await this.calendarReadRunner.isReadUser(userId)) {
        await this.calendarReadRunner.readCalendarForUser(userId);
      }
    } catch (error) {
      this.loggerClient.error(error, 'A calendar read after a Google notification failed');
    }
  }
}
