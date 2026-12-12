import type { DatabaseTransaction } from '../../../src/database/database.domain';
import { RoutineRepository } from '../../../src/routine/routine.repository';
import { RoutineService } from '../../../src/routine/routine.service';
import { TaskRepository } from '../../../src/task/task.repository';

export function openRoutineService(
  transaction: DatabaseTransaction,
  userId: string
): RoutineService {
  return new RoutineService({
    signedInUser: { id: userId },
    routineRepository: new RoutineRepository({ databaseTransaction: transaction }),
    taskRepository: new TaskRepository({ databaseTransaction: transaction }),
  });
}
