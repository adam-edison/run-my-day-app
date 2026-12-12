import type { DatabaseClientInterface } from '../../src/database/database.domain';
import { task } from '../../src/task/task.schema';

export class TestTaskRepository {
  private readonly databaseClient: DatabaseClientInterface;

  constructor({ databaseClient }: { databaseClient: DatabaseClientInterface }) {
    this.databaseClient = databaseClient;
  }

  async createTaskWithDueTimeOnly(userId: string): Promise<void> {
    const values = {
      userId,
      title: 'Submit form',
      status: 'ready' as const,
      priority: 'none' as const,
      dueTime: '17:00',
    };
    await this.databaseClient.runAsUser({
      userId,
      run: transaction => transaction.insert(task).values(values),
    });
  }

  async createTaskWithRepeatOnly(userId: string): Promise<void> {
    const repeat = {
      type: 'rule' as const,
      rule: { frequency: 'daily' as const, interval: 7 },
      basis: 'dueDate' as const,
      ifMissed: 'stayOverdue' as const,
      ends: { type: 'never' as const },
    };
    const values = {
      userId,
      title: 'Water plants',
      status: 'ready' as const,
      priority: 'none' as const,
      repeat,
    };
    await this.databaseClient.runAsUser({
      userId,
      run: transaction => transaction.insert(task).values(values),
    });
  }
}
