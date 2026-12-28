import { StepGroupRepository } from '../../src/task/step-group.repository';
import type { DatabaseTransaction } from '../../src/database/database.domain';
import { TaskTagRepository } from '../../src/task/task-tag.repository';
import { TaskRepository } from '../../src/task/task.repository';

export function createTaskRepository(databaseTransaction: DatabaseTransaction): TaskRepository {
  const stepGroupRepository = new StepGroupRepository({ databaseTransaction });
  const taskTagRepository = new TaskTagRepository({ databaseTransaction });
  return new TaskRepository({ databaseTransaction, stepGroupRepository, taskTagRepository });
}
