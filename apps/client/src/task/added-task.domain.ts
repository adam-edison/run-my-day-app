import type { TaskListApiInterface, TaskListQuery } from '@run-my-day/core/task-screen';

import type { TaskViewActor } from '../task-view/task-view.domain';

export interface AddedTaskInput extends Pick<TaskViewActor, 'send' | 'actorRef'> {
  query: TaskListQuery;
  onRevealRow: (query: TaskListQuery, index: number) => void;
}

export interface AddedTaskReveal extends AddedTaskInput {
  taskListApi: Pick<TaskListApiInterface, 'listPlacedTasks'>;
  addedId: string;
  signal: AbortSignal;
}
