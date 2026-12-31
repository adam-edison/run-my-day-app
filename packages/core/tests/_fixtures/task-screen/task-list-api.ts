import {
  emptyTaskListPage,
  type TaskListApiInterface,
  type TaskListRange,
} from '../../../src/task-screen/task-screen';
import { toViewTask } from '../task-view/view-tasks';

export function createTaskListApi(titles: string[]) {
  const saved = { titles, hasFailed: false };
  const ranges: TaskListRange[] = [];
  const taskListApi: TaskListApiInterface = {
    async readTaskList(_query, range) {
      ranges.push(range);

      if (saved.hasFailed) {
        throw new Error('Read failed');
      }

      const tasks = saved.titles.map(title => toViewTask({ title }));
      return {
        ...emptyTaskListPage,
        tasks: tasks.slice(range.start, range.end),
        savedCount: tasks.length,
        matchCount: tasks.length,
        withinCount: tasks.length,
      };
    },
    listPlacedTasks: async () => [],
    listJoinRequests: async () => [],
    listTaskTitles: async () => [],
  };
  return { taskListApi, saved, ranges };
}
