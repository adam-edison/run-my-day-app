import type { RestoreProgressRequest, UpdateTaskRequest } from '../task/task-request.domain';

type CreatedTaskChange = 'archive' | 'restore';

export type CreatedTaskRequest =
  | { type: 'update'; request: UpdateTaskRequest }
  | { type: 'progress'; request: RestoreProgressRequest };

export interface CreatedTaskInput {
  change: CreatedTaskChange;
  title: string;
  request: CreatedTaskRequest;
}

export interface CreatedTaskProblem {
  type: 'refused' | 'unconfirmed';
  change: CreatedTaskChange;
  title: string;
}
