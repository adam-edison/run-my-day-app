import type { BlockScreenApis, BlockScreenLists } from '../../../src/block-screen/block-screen';

export const emptyLists: BlockScreenLists = {
  blocks: [],
  routines: [],
  tasks: [],
  taskViews: [],
  labels: [],
  skippedTasks: [],
  calendarRead: { events: [], lastReadAt: null, blocksCalendarReads: [], daysAhead: 2 },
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
    taskListApi: { listSkippedTasks: () => Promise.resolve(readLists().skippedTasks) },
    calendarApi: { findEvents: () => Promise.resolve(readLists().calendarRead) },
    dayAndTimeApi: {
      listDayAndTimeHistory: () => Promise.resolve(readLists().dayAndTimeHistory),
    },
  };
}
