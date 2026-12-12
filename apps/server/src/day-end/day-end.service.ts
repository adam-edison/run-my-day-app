import type { LoggerClientInterface } from '../logging/logging.domain';
import type {
  DayEndRepositoryInterface,
  DayEndServiceInput,
  UserTaskRunnerInterface,
} from './day-end.domain';

const CHECK_INTERVAL_MILLISECONDS = 300_000;

export class DayEndService {
  private readonly dayEndRepository: DayEndRepositoryInterface;
  private readonly userTaskRunner: UserTaskRunnerInterface;
  private readonly loggerClient: LoggerClientInterface;

  constructor({ dayEndRepository, userTaskRunner, loggerClient }: DayEndServiceInput) {
    this.dayEndRepository = dayEndRepository;
    this.userTaskRunner = userTaskRunner;
    this.loggerClient = loggerClient;
  }

  start(): void {
    void this.moveOnMissedTasks();
    setInterval(() => void this.moveOnMissedTasks(), CHECK_INTERVAL_MILLISECONDS).unref();
  }

  async moveOnMissedTasks(): Promise<void> {
    try {
      const userIds = await this.dayEndRepository.findUserIds();

      for (const userId of userIds) {
        await this.moveOnForUser(userId);
      }
    } catch (error) {
      this.loggerClient.error(error, 'The day-end check could not list the users');
    }
  }

  private async moveOnForUser(userId: string): Promise<void> {
    try {
      await this.userTaskRunner.moveOnMissedTasks(userId);
    } catch (error) {
      this.loggerClient.error(error, 'The day-end check could not move on the missed tasks', {
        userId,
      });
    }
  }
}
