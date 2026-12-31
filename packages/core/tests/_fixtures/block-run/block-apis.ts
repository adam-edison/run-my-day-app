import type { BlockScreenApis, BlockScreenLists } from '../../../src/block-screen/block-screen';
import type { Routine } from '../../../src/routine/routine';
import type { Task } from '../../../src/task/task';

export const emptyLists: BlockScreenLists = {
  blocks: [],
  routines: [],
  tasks: [],
  taskViews: [],
  labels: [],
  calendarRead: { events: [], lastReadAt: null, daysAhead: 2 },
  dayAndTimeHistory: [],
};

export function toBlockApis(
  readLists: () => BlockScreenLists = () => emptyLists,
  countTaskRead: () => void = () => undefined
): BlockScreenApis {
  return {
    blockApi: { listBlocks: () => Promise.resolve(readLists().blocks) },
    routineApi: { listRoutines: () => Promise.resolve(readLists().routines) },
    taskApi: {
      listTasks: async () => {
        countTaskRead();
        return readLists().tasks;
      },
    },
    taskViewApi: { listTaskViews: () => Promise.resolve(readLists().taskViews) },
    labelApi: { listLabels: () => Promise.resolve(readLists().labels) },
    calendarApi: { findEvents: () => Promise.resolve(readLists().calendarRead) },
    dayAndTimeApi: {
      listDayAndTimeHistory: () => Promise.resolve(readLists().dayAndTimeHistory),
    },
  };
}

export function withSavedTasks(routine: Routine, tasks: Task[]): Routine {
  const entries = routine.entries.map(entry =>
    'task' in entry
      ? { ...entry, task: tasks.find(({ id }) => id === entry.task.id) ?? entry.task }
      : entry
  );
  return { ...routine, entries };
}
