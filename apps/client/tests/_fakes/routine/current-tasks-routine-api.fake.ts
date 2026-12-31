import type { Routine, RoutineIdRequest, RoutineView } from '@run-my-day/core/routine';
import type { LoadRoutineResult } from '@run-my-day/core/routine-editor';
import type { Task } from '@run-my-day/core/task';

import type { TaskApiFake } from '../task/task-api.fake';
import { RoutineApiFake } from './routine-api.fake';

export class CurrentTasksRoutineApiFake extends RoutineApiFake {
  private readonly currentTaskApi: TaskApiFake;

  constructor(routines: Routine[], taskApi: TaskApiFake, views: RoutineView[] = []) {
    super(routines, taskApi, views);
    this.currentTaskApi = taskApi;
  }

  override async getRoutine(request: RoutineIdRequest): Promise<LoadRoutineResult> {
    const result = await super.getRoutine(request);
    return result.type === 'loaded'
      ? { ...result, routine: withCurrentTasks(result.routine, this.currentTaskApi.tasks) }
      : result;
  }
}

function withCurrentTasks(routine: Routine, tasks: Task[]): Routine {
  const entries = routine.entries.map(entry => {
    if ('view' in entry) {
      return entry;
    }

    return 'task' in entry
      ? { ...entry, task: tasks.find(task => task.id === entry.task.id) ?? entry.task }
      : { ...entry, routine: withCurrentTasks(entry.routine, tasks) };
  });
  return { ...routine, entries };
}
