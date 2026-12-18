import { isTerminalStatus } from '@run-my-day/core/task';

import type {
  OpenTaskLockServiceInput,
  OpenTaskLockServiceInterface,
  TaskRepositoryInterface,
} from './task.domain';
import { TaskLockedError } from './task.error';

export class OpenTaskLockService implements OpenTaskLockServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, taskRepository }: OpenTaskLockServiceInput) {
    this.userId = signedInUser.id;
    this.taskRepository = taskRepository;
  }

  async lockOpenTask(taskId: string): Promise<void> {
    const task = await this.taskRepository.lockTask({ id: taskId }, this.userId);

    if (isTerminalStatus(task.status)) {
      throw new TaskLockedError();
    }
  }
}
