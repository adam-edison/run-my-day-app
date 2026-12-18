import { StepGroupRepository } from '../../src/task/step-group.repository';
import type { DatabaseTransaction } from '../../src/database/database.domain';
import { TaskRepository } from '../../src/task/task.repository';

export function createTaskRepository(databaseTransaction: DatabaseTransaction): TaskRepository {
  const stepGroupRepository = new StepGroupRepository({ databaseTransaction });
  return new TaskRepository({ databaseTransaction, stepGroupRepository });
}
