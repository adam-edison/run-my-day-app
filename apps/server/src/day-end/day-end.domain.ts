import type { DatabaseHandle } from '../database/database.domain';
import type { LoggerClientInterface } from '../logging/logging.domain';

export interface DayEndRepositoryInterface {
  findUserIds(): Promise<string[]>;
}

export interface UserTaskRunnerInterface {
  moveOnMissedTasks(userId: string): Promise<void>;
}

export interface DayEndRepositoryInput {
  authDatabaseClient: DatabaseHandle;
}

export interface DayEndServiceInput {
  dayEndRepository: DayEndRepositoryInterface;
  userTaskRunner: UserTaskRunnerInterface;
  loggerClient: LoggerClientInterface;
}
