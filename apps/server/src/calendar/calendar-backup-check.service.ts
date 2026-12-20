import type {
  CalendarBackupCheckServiceInput,
  CalendarBackupCheckServiceInterface,
  CalendarReadRunnerInterface,
} from './calendar.domain';

export class CalendarBackupCheckService implements CalendarBackupCheckServiceInterface {
  private readonly calendarReadRunner: CalendarReadRunnerInterface;
  private readonly loggerClient: CalendarBackupCheckServiceInput['loggerClient'];
  private readonly intervalMilliseconds: number;

  constructor({ calendarReadRunner, loggerClient, config }: CalendarBackupCheckServiceInput) {
    this.calendarReadRunner = calendarReadRunner;
    this.loggerClient = loggerClient;
    this.intervalMilliseconds = config.googleCalendar.checkIntervalMilliseconds;
  }

  start(): void {
    setTimeout(() => void this.checkAndContinue(), this.intervalMilliseconds).unref();
  }

  async checkCalendars(): Promise<void> {
    try {
      await this.readCalendars();
    } catch (error) {
      this.loggerClient.error(error, 'The calendar backup check failed');
    }
  }

  private async checkAndContinue(): Promise<void> {
    await this.checkCalendars();
    this.start();
  }

  private async readCalendars(): Promise<void> {
    const userIds = await this.calendarReadRunner.listReadUserIds();
    for (const userId of userIds) {
      await this.readCalendarForUser(userId);
    }
  }

  private async readCalendarForUser(userId: string): Promise<void> {
    try {
      await this.calendarReadRunner.readCalendarForUser(userId);
    } catch (error) {
      this.loggerClient.error(error, 'A calendar backup read failed for one user');
    }
  }
}
