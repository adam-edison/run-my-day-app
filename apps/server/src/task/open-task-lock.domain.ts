import type { SignedInUser } from '../authentication/authentication.domain';
import type { TaskRepositoryInterface } from './task.domain';

export interface OpenTaskLockServiceInterface {
  lockOpenTask(taskId: string): Promise<void>;
}

export interface OpenTaskLockServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
}
