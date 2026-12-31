import type { Task } from '../task/task.domain';
import type { TaskView, TaskViewContext } from '../task-view/task-view.domain';
import type { SavedRoutine } from './routine.domain';

export type MatchingView = Pick<TaskView, 'id' | 'filter' | 'sorts' | 'manualOrder'>;

export type MatchList = (view: MatchingView, routineTaskIds: ReadonlySet<string>) => string[];

export interface RoutineMembers {
  taskIds: string[];
  views: MatchingView[];
}

export interface MatchSource extends Omit<TaskViewContext, 'routineTaskIds'> {
  tasks: Task[];
}

export interface ViewTaskSource extends MatchSource {
  routines: SavedRoutine[];
  views: TaskView[];
}
