import type { DatabaseClientInterface } from '../../src/database/database.domain';
import { step } from '../../src/task/step.schema';
import type { NewTestStep } from './test-step.domain';

export class TestStepRepository {
  private readonly databaseClient: DatabaseClientInterface;

  constructor({ databaseClient }: { databaseClient: DatabaseClientInterface }) {
    this.databaseClient = databaseClient;
  }

  async createStepAsUser({ queryUserId, rowOwnerId, taskId }: NewTestStep): Promise<void> {
    const values = {
      userId: rowOwnerId,
      taskId,
      position: 1,
      title: 'Pay',
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
    };
    await this.databaseClient.runAsUser({
      userId: queryUserId,
      run: transaction => transaction.insert(step).values(values),
    });
  }
}
