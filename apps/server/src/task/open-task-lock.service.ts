import { isLockedStatus } from '@run-my-day/core/task';

import type {
  OpenTaskLockServiceInput,
  OpenTaskLockServiceInterface,
} from './open-task-lock.domain';
import type { TaskRepositoryInterface } from './task.domain';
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

    if (isLockedStatus(task.status)) {
      throw new TaskLockedError();
    }
  }
}
