import type { TaskListQuery } from '@run-my-day/core/task-screen';

import type { TaskViewActor } from '../task-view/task-view.domain';

export interface AddedTaskInput extends Pick<TaskViewActor, 'send' | 'actorRef'> {
  query: TaskListQuery;
  revealRow: (index: number) => void;
}
